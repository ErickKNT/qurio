import asyncio
from datetime import datetime, timezone
import logging
import re
from typing import Any, Dict, List, Optional, Set, Tuple

import httpx

from app.core.config import settings
from app.modules.achievements.schemas import UnlockedAchievementDTO

logger = logging.getLogger(__name__)

# Espejo exacto de database/supabase/02_seed_curriculum.sql y apps/web/src/lib/api.ts
ACHIEVEMENTS_CATALOG_MAP: Dict[str, Dict[str, Any]] = {
    "first-query": {
        "title": "Primera consulta",
        "description": "Ejecuta tu primera consulta en PostgreSQL 16.",
        "icon": "Terminal",
        "category": "progreso",
        "xp_reward": 50,
    },
    "join-apprentice": {
        "title": "Primer cruce con JOIN",
        "description": "Completaste tu primer reto cruzando tablas con INNER JOIN.",
        "icon": "GitBranch",
        "category": "habilidad",
        "xp_reward": 75,
    },
    "null-detective": {
        "title": "Detector de NULL",
        "description": "Detecta valores ausentes con IS NULL o filas sin coincidencias mediante LEFT JOIN.",
        "icon": "Search",
        "category": "habilidad",
        "xp_reward": 100,
    },
    "streak-3": {
        "title": "Racha de 3 días",
        "description": "Mantén una racha de práctica durante 3 días seguidos.",
        "icon": "Flame",
        "category": "constancia",
        "xp_reward": 100,
    },
    "streak-7": {
        "title": "Semana completa",
        "description": "Mantén una racha de práctica durante 7 días seguidos.",
        "icon": "Award",
        "category": "constancia",
        "xp_reward": 250,
    },
    "speed-runner": {
        "title": "Baja latencia",
        "description": "Ejecuta una consulta evaluada en menos de 5 ms en PostgreSQL.",
        "icon": "Zap",
        "category": "habilidad",
        "xp_reward": 120,
    },
    "window-wizard": {
        "title": "Funciones de ventana",
        "description": "Resuelve un ejercicio usando funciones de ventana (ROW_NUMBER, DENSE_RANK, SUM OVER, LAG).",
        "icon": "Layers",
        "category": "habilidad",
        "xp_reward": 150,
    },
    "cte-architect": {
        "title": "Consultas con CTE",
        "description": "Divide una consulta compleja en pasos claros usando WITH.",
        "icon": "GitBranch",
        "category": "habilidad",
        "xp_reward": 125,
    },
    "dml-operator": {
        "title": "Cambios con DML",
        "description": "Ejecuta tu primer cambio de datos (INSERT, ON CONFLICT, UPDATE, DELETE o RETURNING) en el entorno de práctica.",
        "icon": "Wrench",
        "category": "habilidad",
        "xp_reward": 150,
    },
    "ddl-designer": {
        "title": "Diseño de esquemas",
        "description": "Crea o modifica tablas y restricciones CHECK/FK con DDL.",
        "icon": "Database",
        "category": "habilidad",
        "xp_reward": 175,
    },
    "index-tuner": {
        "title": "Índices en PostgreSQL",
        "description": "Crea o elimina índices B-Tree, UNIQUE o parciales.",
        "icon": "Gauge",
        "category": "habilidad",
        "xp_reward": 200,
    },
    "quarter-master": {
        "title": "22 retos resueltos",
        "description": "Completa 22 retos del plan de estudios (25% del catálogo).",
        "icon": "ShieldCheck",
        "category": "progreso",
        "xp_reward": 120,
    },
    "halfway-engineer": {
        "title": "Mitad del camino",
        "description": "Supera los 44 retos resueltos en PostgreSQL 16 (50% del plan de estudios).",
        "icon": "Trophy",
        "category": "progreso",
        "xp_reward": 250,
    },
    "master-sql": {
        "title": "Plan de estudios completo",
        "description": "Completa los 88 retos de las 4 rutas del plan de estudios (DQL, DML y DDL).",
        "icon": "Sparkles",
        "category": "progreso",
        "xp_reward": 500,
    },
}

_CANONICAL_EXERCISE_RE = re.compile(
    r"^e0000000-0000-0000-0000-0000000000(\d{2})$", re.IGNORECASE
)

_ACHIEVEMENT_EXERCISE_SETS: Dict[str, Tuple[Set[int], Tuple[str, ...]]] = {
    "join-apprentice": ({5, 33, 34, 35, 12}, ("m05", "join")),
    "null-detective": ({77, 6, 13, 36, 37, 38, 53, 81, 86}, ("m06", "null")),
    "cte-architect": ({17, 49, 57, 58, 83, 87}, ("m11", "cte")),
    "window-wizard": ({7, 18, 59, 60, 50, 84, 87}, ("m09", "m10", "m12", "window")),
    "dml-operator": ({61, 62, 63, 64, 80, 65, 66, 67, 68}, ("m13", "m14", "dml")),
    "ddl-designer": ({69, 70, 71, 72}, ("m15", "ddl")),
    "index-tuner": ({73, 74, 75, 76, 88}, ("m16", "index")),
}


def parse_canonical_exercise_number(exercise_id: str) -> Optional[int]:
    match = _CANONICAL_EXERCISE_RE.match(exercise_id.strip())
    return int(match.group(1)) if match else None


def _has_completed_in_set(
    completed_exercise_ids: Set[str],
    canonical_numbers: Set[int],
    legacy_tokens: Tuple[str, ...],
) -> bool:
    for ex_id in completed_exercise_ids:
        num = parse_canonical_exercise_number(ex_id)
        if num is not None and num in canonical_numbers:
            return True
        if any(token in ex_id for token in legacy_tokens):
            return True
    return False


def compute_eligible_achievement_ids(
    completed_exercise_ids: Set[str],
    total_attempts_count: int,
    max_streak_days: int,
    best_execution_time_ms: Optional[float],
) -> List[str]:
    """Evalúa de forma pura y determinista los IDs de logros desbloqueables."""
    completed_count = len(completed_exercise_ids)
    eligible: List[str] = []

    if max(total_attempts_count, completed_count) >= 1:
        eligible.append("first-query")

    for ach_id in (
        "join-apprentice",
        "null-detective",
        "window-wizard",
        "cte-architect",
        "dml-operator",
        "ddl-designer",
        "index-tuner",
    ):
        canonical_numbers, legacy_tokens = _ACHIEVEMENT_EXERCISE_SETS[ach_id]
        if _has_completed_in_set(completed_exercise_ids, canonical_numbers, legacy_tokens):
            eligible.append(ach_id)

    if max_streak_days >= 3:
        eligible.append("streak-3")
    if max_streak_days >= 7:
        eligible.append("streak-7")

    if (
        completed_count > 0
        and best_execution_time_ms is not None
        and 0 < best_execution_time_ms <= 5.0
    ):
        eligible.append("speed-runner")

    if completed_count >= 22:
        eligible.append("quarter-master")
    if completed_count >= 44:
        eligible.append("halfway-engineer")
    if completed_count >= 88:
        eligible.append("master-sql")

    return eligible


def _supabase_headers(prefer: Optional[str] = None) -> Dict[str, str]:
    headers = {
        "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
        "Content-Type": "application/json",
    }
    if prefer:
        headers["Prefer"] = prefer
    return headers


def _parse_total_count(content_range: Optional[str]) -> Optional[int]:
    if not content_range or "/" not in content_range:
        return None
    total_part = content_range.rsplit("/", 1)[-1].strip()
    if total_part.isdigit():
        return int(total_part)
    return None


def _build_dto(achievement_id: str, unlocked_at: str) -> Optional[UnlockedAchievementDTO]:
    meta = ACHIEVEMENTS_CATALOG_MAP.get(achievement_id)
    if not meta:
        return None
    return UnlockedAchievementDTO(
        id=achievement_id,
        title=meta["title"],
        description=meta["description"],
        icon=meta["icon"],
        category=meta["category"],
        xp_reward=int(meta["xp_reward"]),
        unlocked_at=unlocked_at,
    )


async def sync_and_unlock_achievements(
    user_id: str,
    latest_exercise_id: Optional[str] = None,
    latest_execution_time_ms: Optional[float] = None,
    latest_passed: bool = False,
) -> List[UnlockedAchievementDTO]:
    """
    Evalúa y persiste de forma idempotente en public.user_achievements los logros
    recién desbloqueados por un usuario autenticado usando service_role.

    Nota: No muta user_profiles.xp directamente (la RPC record_verified_attempt
    es la única fuente autoritativa para XP de ejercicios).
    """
    if not settings.SUPABASE_SERVICE_ROLE_KEY or not settings.SUPABASE_URL or not user_id:
        return []

    base_url = settings.SUPABASE_URL.rstrip("/")
    headers = _supabase_headers()
    count_headers = _supabase_headers(prefer="count=exact")

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            existing_res, passed_res, count_res, profile_res = await asyncio.gather(
                client.get(
                    f"{base_url}/rest/v1/user_achievements"
                    f"?user_id=eq.{user_id}&select=achievement_id",
                    headers=headers,
                ),
                client.get(
                    f"{base_url}/rest/v1/exercise_attempts"
                    f"?user_id=eq.{user_id}&status=eq.PASSED&select=exercise_id,execution_time_ms",
                    headers=headers,
                ),
                client.get(
                    f"{base_url}/rest/v1/exercise_attempts"
                    f"?user_id=eq.{user_id}&select=id&limit=1",
                    headers=count_headers,
                ),
                client.get(
                    f"{base_url}/rest/v1/user_profiles"
                    f"?id=eq.{user_id}&select=max_streak_days,current_streak_days",
                    headers=headers,
                ),
            )

            existing_ids: Set[str] = set()
            if existing_res.status_code == 200:
                for row in existing_res.json():
                    aid = row.get("achievement_id")
                    if aid:
                        existing_ids.add(str(aid))

            completed_ids: Set[str] = set()
            best_exec_ms: Optional[float] = None
            passed_rows = passed_res.json() if passed_res.status_code == 200 else []
            for row in passed_rows:
                ex_id = row.get("exercise_id")
                if ex_id:
                    completed_ids.add(str(ex_id))
                exec_ms = row.get("execution_time_ms")
                if isinstance(exec_ms, (int, float)) and exec_ms > 0:
                    if best_exec_ms is None or float(exec_ms) < best_exec_ms:
                        best_exec_ms = float(exec_ms)

            if latest_passed and latest_exercise_id:
                completed_ids.add(str(latest_exercise_id))
            if (
                latest_passed
                and latest_execution_time_ms is not None
                and latest_execution_time_ms > 0
            ):
                if best_exec_ms is None or float(latest_execution_time_ms) < best_exec_ms:
                    best_exec_ms = float(latest_execution_time_ms)

            total_attempts = _parse_total_count(count_res.headers.get("Content-Range"))
            if total_attempts is None:
                total_attempts = len(passed_rows) + 1
            total_attempts = max(1, total_attempts)

            max_streak_days = 0
            if profile_res.status_code == 200:
                profile_rows = profile_res.json()
                if profile_rows and isinstance(profile_rows[0], dict):
                    row = profile_rows[0]
                    max_streak_days = max(
                        int(row.get("max_streak_days") or 0),
                        int(row.get("current_streak_days") or 0),
                    )

            eligible_ids = compute_eligible_achievement_ids(
                completed_exercise_ids=completed_ids,
                total_attempts_count=total_attempts,
                max_streak_days=max_streak_days,
                best_execution_time_ms=best_exec_ms,
            )

            new_ids = [aid for aid in eligible_ids if aid not in existing_ids]
            if not new_ids:
                return []

            insert_res = await client.post(
                f"{base_url}/rest/v1/user_achievements?on_conflict=user_id,achievement_id",
                headers=_supabase_headers(prefer="resolution=ignore-duplicates,return=representation"),
                json=[{"user_id": user_id, "achievement_id": aid} for aid in new_ids],
            )
            if insert_res.status_code not in (200, 201):
                logger.warning(
                    f"No se pudieron insertar logros en user_achievements "
                    f"({insert_res.status_code}): {insert_res.text}"
                )
                return []

            inserted_rows = insert_res.json()
            if not isinstance(inserted_rows, list):
                return []

            fallback_now = datetime.now(timezone.utc).isoformat()
            unlocked: List[UnlockedAchievementDTO] = []
            for row in inserted_rows:
                aid = str(row.get("achievement_id") or "")
                unlocked_at = str(row.get("unlocked_at") or fallback_now)
                dto = _build_dto(aid, unlocked_at)
                if dto:
                    unlocked.append(dto)
            return unlocked
    except Exception as exc:
        logger.warning(f"Error sincronizando logros para usuario {user_id}: {exc}")
        return []
