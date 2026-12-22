from datetime import datetime, timedelta, timezone
import logging
import re
from typing import Dict, List, Optional, Set, Tuple
import unicodedata

from fastapi import HTTPException, status
import httpx

from app.core.auth import AuthenticatedUser
from app.core.config import settings
from app.modules.certificates.service import list_user_certificates
from app.modules.curriculum.seed_data import SEED_EXERCISES
from app.modules.profiles.schemas import (
    ProfileSharingSettingsDTO,
    ProfileSharingUpdateRequest,
    PublicAchievementDTO,
    PublicDailyActivityDTO,
    PublicProfileDTO,
    PublicTrackProgressDTO,
)

logger = logging.getLogger(__name__)

_SLUG_REGEX = re.compile(r"^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?$")

RESERVED_SLUGS: Set[str] = {
    "admin",
    "api",
    "auth",
    "dashboard",
    "exercises",
    "exercise",
    "interviews",
    "login",
    "playground",
    "profile",
    "profiles",
    "qurio",
    "reference",
    "register",
    "reset-password",
    "settings",
    "signup",
    "support",
    "tracks",
    "u",
    "user",
    "users",
    "verify",
    "achievements",
    "404",
    "health",
}

_OFFICIAL_TRACKS: List[Tuple[str, str, str, str]] = [
    ("sql-foundations", "Fundamentos de SQL", "sql-foundations", "a0000000-"),
    ("relational-sql", "SQL Relacional", "relational-sql", "b0000000-"),
    ("advanced-queries", "Consultas Avanzadas", "advanced-queries", "c0000000-"),
    ("data-manipulation-ddl", "Manipulación & Diseño DDL", "data-manipulation-ddl", "d0000000-"),
]

# Respaldo en memoria para entornos locales sin Supabase Cloud o sin migración 11 aplicada
_LOCAL_SHARING_BY_USER: Dict[str, Dict[str, object]] = {}
_LOCAL_PROFILE_BY_USER: Dict[str, Dict[str, object]] = {}


def _supabase_headers() -> Dict[str, str]:
    return {
        "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
        "Content-Type": "application/json",
    }


def _has_supabase_service() -> bool:
    return bool(settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY)


def normalize_and_validate_slug(raw_slug: str) -> str:
    slug = (raw_slug or "").strip().lower()
    if not slug or len(slug) < 3 or len(slug) > 40:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="El enlace público debe tener entre 3 y 40 caracteres.",
        )
    if "--" in slug or not _SLUG_REGEX.match(slug):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Usa solo letras minúsculas, números y guiones simples (sin empezar ni terminar con guión).",
        )
    if slug in RESERVED_SLUGS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"El identificador '{slug}' está reservado. Elige otro enlace público.",
        )
    return slug


def _is_valid_lookup_slug(raw_slug: str) -> Optional[str]:
    slug = (raw_slug or "").strip().lower()
    if not slug or len(slug) < 3 or len(slug) > 40:
        return None
    if "--" in slug or not _SLUG_REGEX.match(slug) or slug in RESERVED_SLUGS:
        return None
    return slug


def _slugify_text(raw: str) -> str:
    normalized = unicodedata.normalize("NFKD", raw or "").encode("ascii", "ignore").decode("ascii")
    cleaned = re.sub(r"[^a-z0-9]+", "-", normalized.lower()).strip("-")
    cleaned = re.sub(r"-{2,}", "-", cleaned)
    return cleaned[:34].strip("-")


def _suggest_slug(display_name: Optional[str], username: Optional[str], user_id: str) -> str:
    candidate = _slugify_text(display_name or "")
    if not candidate or len(candidate) < 3:
        candidate = _slugify_text(username or "")
    if not candidate or len(candidate) < 3:
        short_id = re.sub(r"[^a-z0-9]", "", (user_id or "").lower())[:6] or "dev"
        candidate = f"sql-{short_id}"
    if candidate in RESERVED_SLUGS:
        short_id = re.sub(r"[^a-z0-9]", "", (user_id or "").lower())[:4] or "1"
        candidate = f"{candidate}-{short_id}"
    if len(candidate) < 3:
        candidate = f"{candidate}-sql"
    return candidate[:40].strip("-")


def _build_public_url(base_url: str, slug: Optional[str], is_public: bool) -> Optional[str]:
    if not is_public or not slug:
        return None
    clean_base = (base_url or "http://localhost:5173").rstrip("/")
    return f"{clean_base}/u/{slug}"


def _all_seed_exercises():
    return list(SEED_EXERCISES.values()) if isinstance(SEED_EXERCISES, dict) else list(SEED_EXERCISES)


def _compute_track_progress(passed_ids: Set[str]) -> Tuple[int, int, List[PublicTrackProgressDTO]]:
    all_exercises = _all_seed_exercises()
    all_ids = {ex.id for ex in all_exercises}
    tracks_dto: List[PublicTrackProgressDTO] = []

    for track_id, title, slug, prefix in _OFFICIAL_TRACKS:
        track_ids = {ex.id for ex in all_exercises if ex.module_id.startswith(prefix)}
        total = len(track_ids)
        completed = len(passed_ids & track_ids)
        percent = int(round((completed / total) * 100)) if total > 0 else 0
        tracks_dto.append(
            PublicTrackProgressDTO(
                track_id=track_id,
                title=title,
                slug=slug,
                completed_exercises=completed,
                total_exercises=total,
                progress_percent=percent,
            )
        )

    total_all = len(all_ids)
    completed_all = len(passed_ids & all_ids)
    return completed_all, total_all, tracks_dto


async def _fetch_profile_row_by_user(user_id: str) -> Optional[dict]:
    if _has_supabase_service():
        rest_url = (
            f"{settings.SUPABASE_URL.rstrip('/')}/rest/v1/user_profiles"
            f"?id=eq.{user_id}"
            f"&select=id,username,display_name,avatar_url,bio,level,xp,current_streak_days,max_streak_days,created_at,is_public_profile,public_slug"
        )
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                res = await client.get(rest_url, headers=_supabase_headers())
                if res.status_code == 200 and res.json():
                    row = res.json()[0]
                    _LOCAL_PROFILE_BY_USER[user_id] = row
                    return row
                if res.status_code == 400:
                    # Respaldo si migración 11 aún no fue aplicada en Supabase Cloud
                    fallback_url = (
                        f"{settings.SUPABASE_URL.rstrip('/')}/rest/v1/user_profiles"
                        f"?id=eq.{user_id}"
                        f"&select=id,username,display_name,avatar_url,bio,level,xp,current_streak_days,max_streak_days,created_at"
                    )
                    fb_res = await client.get(fallback_url, headers=_supabase_headers())
                    if fb_res.status_code == 200 and fb_res.json():
                        row = fb_res.json()[0]
                        sharing = _LOCAL_SHARING_BY_USER.get(user_id, {})
                        merged = {
                            **row,
                            "is_public_profile": bool(sharing.get("is_public_profile", False)),
                            "public_slug": sharing.get("public_slug"),
                        }
                        _LOCAL_PROFILE_BY_USER[user_id] = merged
                        return merged
        except Exception as e:
            logger.warning(f"No se pudo consultar user_profiles en Supabase: {e}")

    return _LOCAL_PROFILE_BY_USER.get(user_id)


async def get_my_sharing_settings(
    user: AuthenticatedUser,
    default_base_url: str = "http://localhost:5173",
) -> ProfileSharingSettingsDTO:
    row = await _fetch_profile_row_by_user(user.id)
    local_sharing = _LOCAL_SHARING_BY_USER.get(user.id, {})

    is_public = bool(
        row.get("is_public_profile") if row is not None and "is_public_profile" in row else local_sharing.get("is_public_profile", False)
    )
    slug = (
        row.get("public_slug") if row is not None and "public_slug" in row else local_sharing.get("public_slug")
    )
    display_name = (row or {}).get("display_name")
    username = (row or {}).get("username")
    suggested = _suggest_slug(display_name, username, user.id)

    return ProfileSharingSettingsDTO(
        is_public_profile=is_public,
        public_slug=slug,
        public_url=_build_public_url(default_base_url, slug, is_public),
        suggested_slug=suggested,
    )


async def update_my_sharing_settings(
    user: AuthenticatedUser,
    payload: ProfileSharingUpdateRequest,
    default_base_url: str = "http://localhost:5173",
) -> ProfileSharingSettingsDTO:
    existing_row = await _fetch_profile_row_by_user(user.id)
    local_sharing = _LOCAL_SHARING_BY_USER.get(user.id, {})

    current_slug = (
        existing_row.get("public_slug")
        if existing_row is not None and "public_slug" in existing_row
        else local_sharing.get("public_slug")
    )
    display_name = (existing_row or {}).get("display_name") or "Estudiante Qurio"
    username = (existing_row or {}).get("username")
    suggested = _suggest_slug(display_name, username, user.id)

    new_slug: Optional[str] = current_slug
    if payload.public_slug is not None and payload.public_slug.strip() != "":
        new_slug = normalize_and_validate_slug(payload.public_slug)
    elif payload.is_public_profile and not current_slug:
        new_slug = normalize_and_validate_slug(suggested)

    if payload.is_public_profile and not new_slug:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Debes definir un enlace público válido antes de activar tu perfil.",
        )

    # Verificar unicidad en almacén local
    if new_slug:
        for other_uid, other_sharing in _LOCAL_SHARING_BY_USER.items():
            if other_uid != user.id and (str(other_sharing.get("public_slug") or "").lower() == new_slug.lower()):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"El enlace '/u/{new_slug}' ya está en uso por otro usuario.",
                )

    persisted_in_supabase = False
    if _has_supabase_service():
        rest_url = f"{settings.SUPABASE_URL.rstrip('/')}/rest/v1/user_profiles"
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                if new_slug:
                    dup_res = await client.get(
                        f"{rest_url}?public_slug=ilike.{new_slug}&id=neq.{user.id}&select=id",
                        headers=_supabase_headers(),
                    )
                    if dup_res.status_code == 200 and dup_res.json():
                        raise HTTPException(
                            status_code=status.HTTP_409_CONFLICT,
                            detail=f"El enlace '/u/{new_slug}' ya está en uso por otro usuario.",
                        )

                patch_body = {
                    "is_public_profile": payload.is_public_profile,
                    "public_slug": new_slug,
                    "updated_at": datetime.now(timezone.utc).isoformat(),
                }
                patch_res = await client.patch(
                    f"{rest_url}?id=eq.{user.id}",
                    json=patch_body,
                    headers={**_supabase_headers(), "Prefer": "return=representation"},
                )
                if patch_res.status_code in (200, 204):
                    persisted_in_supabase = True
                    if patch_res.status_code == 200 and patch_res.json():
                        updated_row = patch_res.json()[0]
                        _LOCAL_PROFILE_BY_USER[user.id] = {**(existing_row or {}), **updated_row}
                elif patch_res.status_code == 409:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail=f"El enlace '/u/{new_slug}' ya está en uso por otro usuario.",
                    )
                else:
                    logger.warning(
                        f"Supabase no pudo actualizar sharing ({patch_res.status_code}): {patch_res.text}"
                    )
        except HTTPException:
            raise
        except Exception as e:
            logger.warning(f"Error al persistir configuración de perfil público en Supabase: {e}")

    _LOCAL_SHARING_BY_USER[user.id] = {
        "is_public_profile": payload.is_public_profile,
        "public_slug": new_slug,
    }
    if not persisted_in_supabase:
        base_profile = dict(existing_row or _LOCAL_PROFILE_BY_USER.get(user.id) or {})
        base_profile.setdefault("id", user.id)
        base_profile.setdefault("display_name", display_name)
        base_profile.setdefault("avatar_url", None)
        base_profile.setdefault("bio", None)
        base_profile.setdefault("level", 1)
        base_profile.setdefault("xp", 0)
        base_profile.setdefault("current_streak_days", 0)
        base_profile.setdefault("max_streak_days", 0)
        base_profile.setdefault("created_at", datetime.now(timezone.utc).isoformat())
        base_profile["is_public_profile"] = payload.is_public_profile
        base_profile["public_slug"] = new_slug
        _LOCAL_PROFILE_BY_USER[user.id] = base_profile

    return ProfileSharingSettingsDTO(
        is_public_profile=payload.is_public_profile,
        public_slug=new_slug,
        public_url=_build_public_url(default_base_url, new_slug, payload.is_public_profile),
        suggested_slug=suggested,
    )


async def _fetch_public_profile_row_by_slug(slug: str) -> Optional[dict]:
    if _has_supabase_service():
        rest_url = (
            f"{settings.SUPABASE_URL.rstrip('/')}/rest/v1/user_profiles"
            f"?public_slug=ilike.{slug}&is_public_profile=eq.true"
            f"&select=id,display_name,avatar_url,bio,level,xp,current_streak_days,max_streak_days,created_at,is_public_profile,public_slug"
        )
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                res = await client.get(rest_url, headers=_supabase_headers())
                if res.status_code == 200 and res.json():
                    return res.json()[0]
                if res.status_code == 200 and not res.json():
                    return None
        except Exception as e:
            logger.warning(f"No se pudo consultar perfil público '{slug}' en Supabase: {e}")

    for uid, sharing in _LOCAL_SHARING_BY_USER.items():
        if bool(sharing.get("is_public_profile")) and str(sharing.get("public_slug") or "").lower() == slug:
            profile = _LOCAL_PROFILE_BY_USER.get(uid)
            if profile:
                return {**profile, "id": uid, "public_slug": sharing.get("public_slug"), "is_public_profile": True}
    return None


async def _fetch_passed_exercise_ids(user_id: str) -> Set[str]:
    if not _has_supabase_service():
        return set()
    url = (
        f"{settings.SUPABASE_URL.rstrip('/')}/rest/v1/exercise_attempts"
        f"?user_id=eq.{user_id}&status=eq.PASSED&select=exercise_id"
    )
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            res = await client.get(url, headers=_supabase_headers())
            if res.status_code == 200:
                return {r["exercise_id"] for r in res.json() if r.get("exercise_id")}
    except Exception as e:
        logger.warning(f"No se pudo consultar exercise_attempts públicos: {e}")
    return set()


async def _fetch_daily_activity(user_id: str) -> List[PublicDailyActivityDTO]:
    if not _has_supabase_service():
        return []
    since_date = (datetime.now(timezone.utc) - timedelta(days=90)).date().isoformat()
    url = (
        f"{settings.SUPABASE_URL.rstrip('/')}/rest/v1/user_daily_activity"
        f"?user_id=eq.{user_id}&activity_date=gte.{since_date}"
        f"&order=activity_date.asc&select=activity_date,exercises_solved,xp_earned"
    )
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            res = await client.get(url, headers=_supabase_headers())
            if res.status_code == 200:
                return [
                    PublicDailyActivityDTO(
                        activity_date=str(r["activity_date"]),
                        exercises_solved=int(r.get("exercises_solved") or 0),
                        xp_earned=int(r.get("xp_earned") or 0),
                    )
                    for r in res.json()
                    if r.get("activity_date")
                ]
    except Exception as e:
        logger.warning(f"No se pudo consultar user_daily_activity público: {e}")
    return []


async def _fetch_achievements(user_id: str) -> List[PublicAchievementDTO]:
    if not _has_supabase_service():
        return []
    url = (
        f"{settings.SUPABASE_URL.rstrip('/')}/rest/v1/user_achievements"
        f"?user_id=eq.{user_id}"
        f"&select=unlocked_at,achievements(id,name,description,icon,category)"
    )
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            res = await client.get(url, headers=_supabase_headers())
            if res.status_code == 200:
                results: List[PublicAchievementDTO] = []
                for row in res.json():
                    ach = row.get("achievements")
                    if not isinstance(ach, dict) or not ach.get("id"):
                        continue
                    results.append(
                        PublicAchievementDTO(
                            id=str(ach["id"]),
                            name=str(ach.get("name") or ach["id"]),
                            description=str(ach.get("description") or ""),
                            icon=str(ach.get("icon") or "award"),
                            category=str(ach.get("category") or "general"),
                            unlocked_at=row.get("unlocked_at"),
                        )
                    )
                return results
    except Exception as e:
        logger.warning(f"No se pudo consultar user_achievements público: {e}")
    return []


async def get_public_profile_by_slug(
    raw_slug: str,
    default_base_url: str = "http://localhost:5173",
) -> Optional[PublicProfileDTO]:
    slug = _is_valid_lookup_slug(raw_slug)
    if not slug:
        return None

    row = await _fetch_public_profile_row_by_slug(slug)
    if not row or not bool(row.get("is_public_profile")):
        return None

    user_id = str(row["id"])
    passed_ids = await _fetch_passed_exercise_ids(user_id)
    completed_count, total_count, tracks = _compute_track_progress(passed_ids)
    daily_activity = await _fetch_daily_activity(user_id)
    achievements = await _fetch_achievements(user_id)
    all_certs = await list_user_certificates(user_id, default_base_url=default_base_url)
    public_certs = [c for c in all_certs if not c.is_qa_preview]

    return PublicProfileDTO(
        public_slug=str(row.get("public_slug") or slug).lower(),
        display_name=str(row.get("display_name") or "Estudiante Qurio"),
        avatar_url=row.get("avatar_url"),
        bio=row.get("bio"),
        level=int(row.get("level") or 1),
        xp=int(row.get("xp") or 0),
        current_streak_days=int(row.get("current_streak_days") or 0),
        max_streak_days=int(row.get("max_streak_days") or 0),
        member_since=str(row.get("created_at") or datetime.now(timezone.utc).isoformat()),
        completed_exercises=completed_count,
        total_exercises=total_count,
        tracks=tracks,
        certificates=public_certs,
        achievements=achievements,
        daily_activity=daily_activity,
    )
