from datetime import datetime, timedelta, timezone
import logging
import random
from typing import Dict, List, Optional, Tuple
import uuid

from fastapi import HTTPException, status
import httpx

from app.core.config import settings
from app.modules.interviews.catalog import (
    CHALLENGES_BY_ID,
    TEMPLATES_BY_ID,
    InterviewChallengeDefinition,
    InterviewTemplateDefinition,
    get_template_summaries,
)
from app.modules.interviews.quality import analyze_sql_quality
from app.modules.interviews.schemas import (
    InterviewChallengePublic,
    InterviewRunResponse,
    InterviewSessionDetail,
    InterviewSessionSummary,
    InterviewSubmitResponse,
    InterviewTemplateSummary,
)
from app.modules.runner.evaluator import evaluate_solution
from app.modules.runner.schemas import EvaluationStatus, ExecutionMode
from app.modules.runner.service import sandbox_runner

logger = logging.getLogger(__name__)

# Respaldo en memoria para entornos locales sin Supabase Cloud o sin migración 08 ejecutada
_LOCAL_SESSIONS: Dict[str, dict] = {}
_LOCAL_SUBMISSIONS: Dict[str, Dict[str, dict]] = {}


def reset_local_interview_store() -> None:
    """Limpia el almacén en memoria (uso exclusivo en pruebas automatizadas)."""
    _LOCAL_SESSIONS.clear()
    _LOCAL_SUBMISSIONS.clear()


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


def _parse_dt(raw: object) -> datetime:
    if isinstance(raw, datetime):
        return raw if raw.tzinfo else raw.replace(tzinfo=timezone.utc)
    if isinstance(raw, str):
        return datetime.fromisoformat(raw.replace("Z", "+00:00"))
    return _now_utc()


def _supabase_configured() -> bool:
    return bool(settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY)


def _supabase_headers(prefer: str = "return=representation") -> Dict[str, str]:
    return {
        "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
        "Content-Type": "application/json",
        "Prefer": prefer,
    }


async def _sb_get(path: str, params: dict) -> Optional[list]:
    if not _supabase_configured():
        return None
    url = f"{settings.SUPABASE_URL}/rest/v1/{path}"
    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.get(url, headers=_supabase_headers(), params=params)
        if resp.status_code == 200:
            return resp.json()
        logger.warning("Supabase GET %s devolvió %s: %s", path, resp.status_code, resp.text[:200])
    except Exception as exc:
        logger.warning("Error consultando Supabase (%s): %s", path, exc)
    return None


async def _sb_insert(path: str, payload: dict) -> Optional[dict]:
    if not _supabase_configured():
        return None
    url = f"{settings.SUPABASE_URL}/rest/v1/{path}"
    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.post(url, headers=_supabase_headers(), json=payload)
        if resp.status_code in (200, 201) and resp.json():
            return resp.json()[0]
        logger.warning("Supabase INSERT %s devolvió %s: %s", path, resp.status_code, resp.text[:200])
    except Exception as exc:
        logger.warning("Error insertando en Supabase (%s): %s", path, exc)
    return None


async def _sb_patch(path: str, params: dict, payload: dict) -> Optional[dict]:
    if not _supabase_configured():
        return None
    url = f"{settings.SUPABASE_URL}/rest/v1/{path}"
    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.patch(url, headers=_supabase_headers(), params=params, json=payload)
        if resp.status_code in (200, 204):
            data = resp.json() if resp.content else []
            return data[0] if data else payload
        logger.warning("Supabase PATCH %s devolvió %s: %s", path, resp.status_code, resp.text[:200])
    except Exception as exc:
        logger.warning("Error actualizando en Supabase (%s): %s", path, exc)
    return None


async def _sb_upsert_submission(payload: dict) -> Optional[dict]:
    if not _supabase_configured():
        return None
    url = f"{settings.SUPABASE_URL}/rest/v1/interview_submissions?on_conflict=session_id,challenge_id"
    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.post(
                url,
                headers=_supabase_headers("return=representation,resolution=merge-duplicates"),
                json=payload,
            )
        if resp.status_code in (200, 201) and resp.json():
            return resp.json()[0]
        logger.warning("Supabase UPSERT interview_submissions devolvió %s: %s", resp.status_code, resp.text[:200])
    except Exception as exc:
        logger.warning("Error en upsert de interview_submissions: %s", exc)
    return None


def _compute_remaining_seconds(expires_at: datetime, status_val: str, now: Optional[datetime] = None) -> int:
    if status_val != "in_progress":
        return 0
    ref = now or _now_utc()
    return max(0, int((expires_at - ref).total_seconds()))


def _format_duration_label(seconds: int) -> str:
    mins, secs = divmod(max(0, int(seconds)), 60)
    if mins == 0:
        return f"{secs}s"
    return f"{mins}m {secs:02d}s"


def _build_time_feedback(elapsed_seconds: int, duration_seconds: int, status_val: str) -> str:
    used_pct = round((elapsed_seconds / max(1, duration_seconds)) * 100)
    if status_val == "expired":
        return (
            f"Tiempo agotado ({_format_duration_label(duration_seconds)}). "
            "Practica dividir tu tiempo en bloques de ~10–12 minutos por reto."
        )
    return (
        f"Completaste la sesión en {_format_duration_label(elapsed_seconds)} "
        f"de {_format_duration_label(duration_seconds)} ({used_pct}% del tiempo disponible)."
    )


def _build_overall_feedback(passed_count: int, total_challenges: int, total_failed: int, status_val: str) -> str:
    if passed_count == total_challenges and total_failed == 0:
        return "Desempeño sobresaliente: resolviste los 3 retos al primer intento sin errores."
    if passed_count == total_challenges:
        return (
            f"Aprobaste los {total_challenges} retos con {total_failed} intento(s) fallido(s). "
            "Revisa los casos donde tuviste más fricción para ganar velocidad en entrevistas reales."
        )
    if status_val == "expired":
        return (
            f"Resolviste {passed_count} de {total_challenges} retos antes de agotarse el reloj "
            f"({total_failed} intento(s) fallido(s)). Estudia las soluciones de referencia abajo."
        )
    return (
        f"Cerraste con {passed_count} de {total_challenges} retos aprobados y {total_failed} intento(s) fallido(s). "
        "Compara tus consultas con las soluciones de referencia para cerrar brechas."
    )


def _build_challenge_feedback(passed: bool, failed_attempts: int, seconds_to_pass: Optional[int]) -> str:
    if passed:
        time_part = f" en {_format_duration_label(seconds_to_pass)}" if seconds_to_pass is not None else ""
        if failed_attempts == 0:
            return f"Resuelto al primer intento{time_part}."
        return f"Resuelto{time_part} tras {failed_attempts} intento(s) fallido(s)."
    if failed_attempts > 0:
        return f"No resuelto ({failed_attempts} intento(s) fallido(s)). Revisa la solución de referencia."
    return "Sin intentos registrados."


def _get_template_or_404(template_id: str) -> InterviewTemplateDefinition:
    tpl = TEMPLATES_BY_ID.get(template_id)
    if not tpl:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Simulacro '{template_id}' no encontrado.",
        )
    return tpl


async def _load_session_row(user_id: str, session_id: str) -> dict:
    local = _LOCAL_SESSIONS.get(session_id)
    if local and local["user_id"] == user_id:
        return local

    rows = await _sb_get("interview_sessions", {"id": f"eq.{session_id}", "user_id": f"eq.{user_id}", "limit": "1"})
    if rows:
        _LOCAL_SESSIONS[session_id] = rows[0]
        return rows[0]

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sesión de entrevista no encontrada.")


async def _load_submissions_map(session_id: str) -> Dict[str, dict]:
    local_map = _LOCAL_SUBMISSIONS.get(session_id)
    if local_map is not None and not _supabase_configured():
        return local_map

    rows = await _sb_get("interview_submissions", {"session_id": f"eq.{session_id}"})
    if rows is not None:
        mapped = {r["challenge_id"]: r for r in rows}
        _LOCAL_SUBMISSIONS[session_id] = mapped
        return mapped
    return local_map or {}


async def _save_session_update(session_row: dict, updates: dict) -> dict:
    session_row.update(updates)
    _LOCAL_SESSIONS[session_row["id"]] = session_row
    await _sb_patch(
        "interview_sessions",
        {"id": f"eq.{session_row['id']}", "user_id": f"eq.{session_row['user_id']}"},
        updates,
    )
    return session_row


async def _expire_if_needed(session_row: dict, subs_map: Optional[Dict[str, dict]] = None) -> dict:
    if session_row["status"] != "in_progress":
        return session_row
    now = _now_utc()
    expires_at = _parse_dt(session_row["expires_at"])
    if now < expires_at:
        return session_row

    if subs_map is None:
        subs_map = await _load_submissions_map(session_row["id"])
    passed_count = sum(1 for s in subs_map.values() if s.get("passed"))
    total = int(session_row["total_challenges"])
    duration_seconds = int(session_row["duration_seconds"])
    score = round((passed_count / max(1, total)) * 100)
    updates = {
        "status": "expired",
        "finished_at": expires_at.isoformat(),
        "elapsed_seconds": duration_seconds,
        "passed_count": passed_count,
        "score": score,
    }
    return await _save_session_update(session_row, updates)


def _row_to_summary(row: dict) -> InterviewSessionSummary:
    tpl = TEMPLATES_BY_ID.get(row["template_id"])
    started_at = _parse_dt(row["started_at"])
    expires_at = _parse_dt(row["expires_at"])
    finished_at = _parse_dt(row["finished_at"]) if row.get("finished_at") else None
    status_val = row["status"]
    remaining = _compute_remaining_seconds(expires_at, status_val)
    elapsed = int(row.get("elapsed_seconds") or 0)
    if status_val == "in_progress":
        elapsed = max(0, min(int(row["duration_seconds"]), int((_now_utc() - started_at).total_seconds())))
    return InterviewSessionSummary(
        id=row["id"],
        template_id=row["template_id"],
        template_title=tpl.title if tpl else row["template_id"],
        seniority=tpl.seniority if tpl else "Junior",
        status=status_val,
        started_at=started_at,
        expires_at=expires_at,
        finished_at=finished_at,
        duration_seconds=int(row["duration_seconds"]),
        elapsed_seconds=elapsed,
        remaining_seconds=remaining,
        score=int(row.get("score") or 0),
        passed_count=int(row.get("passed_count") or 0),
        total_challenges=int(row.get("total_challenges") or 3),
    )


def _resolve_session_challenges(
    row: dict, tpl: InterviewTemplateDefinition
) -> List[InterviewChallengeDefinition]:
    raw_ids = row.get("challenge_ids")
    if isinstance(raw_ids, list) and raw_ids:
        by_id = {ch.id: ch for ch in tpl.challenges}
        resolved = [by_id[cid] for cid in raw_ids if isinstance(cid, str) and cid in by_id]
        if resolved:
            return resolved
    return list(tpl.challenges[: tpl.session_challenge_count])


async def _select_rotated_challenge_ids(
    user_id: str, tpl: InterviewTemplateDefinition
) -> List[str]:
    target_count = max(1, min(tpl.session_challenge_count, len(tpl.challenges)))
    recent_rows = await _sb_get(
        "interview_sessions",
        {
            "user_id": f"eq.{user_id}",
            "template_id": f"eq.{tpl.id}",
            "order": "started_at.desc",
            "limit": "1",
        },
    )
    if recent_rows is None:
        local_matches = sorted(
            [
                r
                for r in _LOCAL_SESSIONS.values()
                if r["user_id"] == user_id and r["template_id"] == tpl.id
            ],
            key=lambda r: _parse_dt(r["started_at"]),
            reverse=True,
        )
        recent_rows = local_matches[:1]

    recent_ids = set()
    if recent_rows:
        last_row = recent_rows[0]
        last_ids = last_row.get("challenge_ids")
        if isinstance(last_ids, list) and last_ids:
            recent_ids = {cid for cid in last_ids if isinstance(cid, str)}
        else:
            recent_ids = {ch.id for ch in tpl.challenges[:target_count]}

    unseen = [ch.id for ch in tpl.challenges if ch.id not in recent_ids]
    seen = [ch.id for ch in tpl.challenges if ch.id in recent_ids]
    random.shuffle(unseen)
    random.shuffle(seen)
    return (unseen + seen)[:target_count]


def _build_session_detail(row: dict, subs_map: Dict[str, dict]) -> InterviewSessionDetail:
    summary = _row_to_summary(row)
    tpl = _get_template_or_404(row["template_id"])
    session_challenges = _resolve_session_challenges(row, tpl)
    is_finished = summary.status in ("completed", "expired")
    started_at = summary.started_at
    total_failed = 0
    challenges: List[InterviewChallengePublic] = []

    for idx, ch in enumerate(session_challenges):
        sub = subs_map.get(ch.id, {})
        passed = bool(sub.get("passed", False))
        failed = int(sub.get("failed_attempts", 0))
        total_failed += failed
        last_sql = str(sub.get("last_sql", ""))
        seconds_to_pass: Optional[int] = None
        if passed and sub.get("first_passed_at"):
            passed_dt = _parse_dt(sub["first_passed_at"])
            seconds_to_pass = max(1, int((passed_dt - started_at).total_seconds()))

        challenges.append(
            InterviewChallengePublic(
                id=ch.id,
                order=idx + 1,
                title=ch.title,
                prompt=ch.prompt,
                skill_tag=ch.skill_tag,
                expected_columns=list(ch.expected_columns),
                check_order=ch.check_order,
                passed=passed,
                attempts_count=int(sub.get("attempts_count", 0)),
                failed_attempts=failed,
                last_sql=last_sql,
                seconds_to_pass=seconds_to_pass,
                feedback_note=_build_challenge_feedback(passed, failed, seconds_to_pass) if is_finished else None,
                reference_solution=ch.solution_query if is_finished else None,
                explanation=ch.explanation if is_finished else None,
                quality_notes=analyze_sql_quality(last_sql, passed) if is_finished else [],
                recommended_track_slug=ch.recommended_track_slug if is_finished else None,
                recommended_module_label=ch.recommended_module_label if is_finished else None,
            )
        )

    return InterviewSessionDetail(
        **summary.model_dump(),
        time_feedback=_build_time_feedback(summary.elapsed_seconds, summary.duration_seconds, summary.status)
        if is_finished
        else None,
        overall_feedback=_build_overall_feedback(
            summary.passed_count, summary.total_challenges, total_failed, summary.status
        )
        if is_finished
        else None,
        challenges=challenges,
    )


def list_templates() -> List[InterviewTemplateSummary]:
    return get_template_summaries()


async def list_user_sessions(user_id: str) -> List[InterviewSessionSummary]:
    rows = await _sb_get(
        "interview_sessions",
        {"user_id": f"eq.{user_id}", "order": "started_at.desc", "limit": "25"},
    )
    if rows is None:
        rows = sorted(
            [r for r in _LOCAL_SESSIONS.values() if r["user_id"] == user_id],
            key=lambda r: _parse_dt(r["started_at"]),
            reverse=True,
        )
    else:
        for r in rows:
            _LOCAL_SESSIONS[r["id"]] = r

    result: List[InterviewSessionSummary] = []
    for row in rows:
        updated = await _expire_if_needed(row)
        result.append(_row_to_summary(updated))
    return result


async def start_or_resume_session(user_id: str, template_id: str) -> InterviewSessionDetail:
    tpl = _get_template_or_404(template_id)

    # Buscar sesión in_progress existente
    existing_rows = await _sb_get(
        "interview_sessions",
        {"user_id": f"eq.{user_id}", "status": "eq.in_progress", "order": "started_at.desc", "limit": "5"},
    )
    if existing_rows is None:
        existing_rows = [
            r for r in _LOCAL_SESSIONS.values() if r["user_id"] == user_id and r["status"] == "in_progress"
        ]

    for row in existing_rows:
        subs = await _load_submissions_map(row["id"])
        checked = await _expire_if_needed(row, subs)
        if checked["status"] == "in_progress":
            return _build_session_detail(checked, subs)

    now = _now_utc()
    duration_seconds = tpl.duration_minutes * 60
    expires_at = now + timedelta(seconds=duration_seconds)
    session_id = str(uuid.uuid4())
    selected_ids = await _select_rotated_challenge_ids(user_id, tpl)
    new_row = {
        "id": session_id,
        "user_id": user_id,
        "template_id": tpl.id,
        "status": "in_progress",
        "started_at": now.isoformat(),
        "expires_at": expires_at.isoformat(),
        "finished_at": None,
        "duration_seconds": duration_seconds,
        "elapsed_seconds": 0,
        "score": 0,
        "passed_count": 0,
        "total_challenges": len(selected_ids),
        "challenge_ids": selected_ids,
    }
    inserted = await _sb_insert("interview_sessions", new_row)
    if inserted is None and _supabase_configured():
        # Compatibilidad si la migración 10_interview_v2_rotation.sql aún no fue aplicada
        legacy_row = {k: v for k, v in new_row.items() if k != "challenge_ids"}
        inserted = await _sb_insert("interview_sessions", legacy_row)
        if inserted is not None:
            inserted["challenge_ids"] = selected_ids
    saved = inserted or new_row
    if not saved.get("challenge_ids"):
        saved["challenge_ids"] = selected_ids
    _LOCAL_SESSIONS[saved["id"]] = saved
    _LOCAL_SUBMISSIONS[saved["id"]] = {}
    return _build_session_detail(saved, {})


async def get_session_detail(user_id: str, session_id: str) -> InterviewSessionDetail:
    row = await _load_session_row(user_id, session_id)
    subs = await _load_submissions_map(session_id)
    row = await _expire_if_needed(row, subs)
    return _build_session_detail(row, subs)


def _assert_challenge_in_session(session_row: dict, challenge_id: str) -> None:
    tpl = _get_template_or_404(session_row["template_id"])
    session_challenges = _resolve_session_challenges(session_row, tpl)
    if not any(ch.id == challenge_id for ch in session_challenges):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"El reto '{challenge_id}' no pertenece a este simulacro.",
        )


async def run_session_query(
    user_id: str, session_id: str, challenge_id: str, sql: str, client_ip: str = "unknown"
) -> InterviewRunResponse:
    row = await _load_session_row(user_id, session_id)
    _assert_challenge_in_session(row, challenge_id)
    subs = await _load_submissions_map(session_id)
    row = await _expire_if_needed(row, subs)

    if row["status"] != "in_progress":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="La sesión de entrevista ya finalizó o expiró. No es posible ejecutar más consultas.",
        )

    execution = await sandbox_runner.execute_query(
        sql,
        client_ip=client_ip,
        user_id=user_id,
        mode=ExecutionMode.READ_ONLY,
        target_schema="interview_saas",
    )
    remaining = _compute_remaining_seconds(_parse_dt(row["expires_at"]), row["status"])
    return InterviewRunResponse(execution=execution, remaining_seconds=remaining)


async def submit_session_challenge(
    user_id: str, session_id: str, challenge_id: str, sql: str, client_ip: str = "unknown"
) -> InterviewSubmitResponse:
    row = await _load_session_row(user_id, session_id)
    _assert_challenge_in_session(row, challenge_id)
    subs = await _load_submissions_map(session_id)
    row = await _expire_if_needed(row, subs)

    if row["status"] != "in_progress":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="La sesión de entrevista ya finalizó o expiró. No se admiten nuevos envíos.",
        )

    challenge = CHALLENGES_BY_ID[challenge_id]
    student_res = await sandbox_runner.execute_query(
        sql,
        client_ip=client_ip,
        user_id=user_id,
        mode=ExecutionMode.READ_ONLY,
        target_schema="interview_saas",
    )
    expected_res = await sandbox_runner.execute_query(
        challenge.solution_query,
        client_ip="system",
        user_id="system",
        mode=ExecutionMode.READ_ONLY,
        target_schema="interview_saas",
    )
    evaluation = evaluate_solution(
        student_result=student_res,
        expected_result=expected_res,
        check_order=challenge.check_order,
        base_xp=0,
        hints_used=0,
        student_sql=sql,
        expected_sql=challenge.solution_query,
    )
    is_passed = evaluation.status == EvaluationStatus.PASSED
    now = _now_utc()

    prev = subs.get(challenge_id, {})
    prev_passed = bool(prev.get("passed", False))
    attempts_count = int(prev.get("attempts_count", 0)) + 1
    failed_attempts = int(prev.get("failed_attempts", 0)) + (0 if is_passed else 1)
    first_attempt_at = prev.get("first_attempt_at") or now.isoformat()
    first_passed_at = prev.get("first_passed_at") or (now.isoformat() if is_passed else None)

    sub_payload = {
        "session_id": session_id,
        "user_id": user_id,
        "challenge_id": challenge_id,
        "last_sql": sql,
        "passed": prev_passed or is_passed,
        "attempts_count": attempts_count,
        "failed_attempts": failed_attempts,
        "first_attempt_at": first_attempt_at,
        "first_passed_at": first_passed_at,
        "last_execution_ms": student_res.execution_time_ms,
        "updated_at": now.isoformat(),
    }
    saved_sub = await _sb_upsert_submission(sub_payload) or sub_payload
    subs[challenge_id] = saved_sub
    _LOCAL_SUBMISSIONS[session_id] = subs

    passed_count = sum(1 for s in subs.values() if s.get("passed"))
    total = int(row["total_challenges"])
    session_completed = passed_count >= total

    if session_completed:
        started_at = _parse_dt(row["started_at"])
        elapsed = max(1, min(int(row["duration_seconds"]), int((now - started_at).total_seconds())))
        await _save_session_update(
            row,
            {
                "status": "completed",
                "finished_at": now.isoformat(),
                "elapsed_seconds": elapsed,
                "passed_count": passed_count,
                "score": 100,
            },
        )
        detail = _build_session_detail(row, subs)
        return InterviewSubmitResponse(
            evaluation=evaluation,
            challenge_passed=is_passed,
            attempts_count=attempts_count,
            failed_attempts=failed_attempts,
            session_completed=True,
            remaining_seconds=0,
            session=detail,
        )

    await _save_session_update(
        row,
        {
            "passed_count": passed_count,
            "score": round((passed_count / max(1, total)) * 100),
        },
    )
    remaining = _compute_remaining_seconds(_parse_dt(row["expires_at"]), row["status"], now)
    return InterviewSubmitResponse(
        evaluation=evaluation,
        challenge_passed=is_passed,
        attempts_count=attempts_count,
        failed_attempts=failed_attempts,
        session_completed=False,
        remaining_seconds=remaining,
        session=None,
    )


async def finish_session(user_id: str, session_id: str) -> InterviewSessionDetail:
    row = await _load_session_row(user_id, session_id)
    subs = await _load_submissions_map(session_id)
    row = await _expire_if_needed(row, subs)

    if row["status"] == "in_progress":
        now = _now_utc()
        started_at = _parse_dt(row["started_at"])
        elapsed = max(1, min(int(row["duration_seconds"]), int((now - started_at).total_seconds())))
        passed_count = sum(1 for s in subs.values() if s.get("passed"))
        total = int(row["total_challenges"])
        await _save_session_update(
            row,
            {
                "status": "completed",
                "finished_at": now.isoformat(),
                "elapsed_seconds": elapsed,
                "passed_count": passed_count,
                "score": round((passed_count / max(1, total)) * 100),
            },
        )

    return _build_session_detail(row, subs)
