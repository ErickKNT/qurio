import asyncio
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.core.auth import AuthenticatedUser, get_required_current_user
from app.core.rate_limit import check_rate_limit, concurrency_semaphore, get_client_ip
from app.core.system_state import system_state
from app.modules.interviews.schemas import (
    InterviewQueryRequest,
    InterviewRunResponse,
    InterviewSessionDetail,
    InterviewSessionSummary,
    InterviewSubmitResponse,
    InterviewTemplateSummary,
    StartSessionRequest,
)
from app.modules.interviews.service import (
    finish_session,
    get_session_detail,
    list_templates,
    list_user_sessions,
    run_session_query,
    start_or_resume_session,
    submit_session_challenge,
)

router = APIRouter(prefix="/interviews", tags=["Entrevistas Técnicas"])


async def _guard_interview_sandbox_execution(request: Request, user: AuthenticatedUser) -> str:
    """Aplica killswitch de mantenimiento, rate limit e IP segura antes de ejecutar SQL de entrevistas."""
    if system_state.is_maintenance_mode:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="El sandbox SQL se encuentra temporalmente en mantenimiento. Intenta nuevamente en unos minutos.",
        )
    await check_rate_limit(request, user)
    return get_client_ip(request)


async def _acquire_sandbox_slot() -> None:
    try:
        await asyncio.wait_for(concurrency_semaphore.acquire(), timeout=5.0)
    except asyncio.TimeoutError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="El sandbox SQL está saturado temporalmente. Intenta nuevamente en unos segundos.",
        )


@router.get("/templates", response_model=List[InterviewTemplateSummary])
async def get_interview_templates(
    _user: AuthenticatedUser = Depends(get_required_current_user),
):
    """Lista los simulacros de entrevista técnica disponibles (sin soluciones)."""
    return list_templates()


@router.get("/sessions", response_model=List[InterviewSessionSummary])
async def get_my_interview_sessions(
    user: AuthenticatedUser = Depends(get_required_current_user),
):
    """Lista el historial de sesiones de entrevista del usuario autenticado."""
    return await list_user_sessions(user.id)


@router.post("/sessions", response_model=InterviewSessionDetail)
async def create_or_resume_interview_session(
    payload: StartSessionRequest,
    user: AuthenticatedUser = Depends(get_required_current_user),
):
    """Inicia un nuevo simulacro o reanuda la sesión in_progress vigente."""
    return await start_or_resume_session(user.id, payload.template_id)


@router.get("/sessions/{session_id}", response_model=InterviewSessionDetail)
async def get_interview_session(
    session_id: str,
    user: AuthenticatedUser = Depends(get_required_current_user),
):
    """Obtiene el detalle de una sesión (oculta soluciones mientras está in_progress)."""
    return await get_session_detail(user.id, session_id)


@router.post("/sessions/{session_id}/run", response_model=InterviewRunResponse)
async def run_interview_query(
    session_id: str,
    payload: InterviewQueryRequest,
    request: Request,
    user: AuthenticatedUser = Depends(get_required_current_user),
):
    """Ejecuta una consulta de prueba en modo READ_ONLY sobre el esquema interview_saas."""
    client_ip = await _guard_interview_sandbox_execution(request, user)
    await _acquire_sandbox_slot()
    try:
        return await run_session_query(user.id, session_id, payload.challenge_id, payload.sql, client_ip)
    finally:
        concurrency_semaphore.release()


@router.post("/sessions/{session_id}/submit", response_model=InterviewSubmitResponse)
async def submit_interview_challenge(
    session_id: str,
    payload: InterviewQueryRequest,
    request: Request,
    user: AuthenticatedUser = Depends(get_required_current_user),
):
    """Evalúa semánticamente un reto de la entrevista y auto-cierra al aprobar los 3."""
    client_ip = await _guard_interview_sandbox_execution(request, user)
    await _acquire_sandbox_slot()
    try:
        return await submit_session_challenge(user.id, session_id, payload.challenge_id, payload.sql, client_ip)
    finally:
        concurrency_semaphore.release()


@router.post("/sessions/{session_id}/finish", response_model=InterviewSessionDetail)
async def finish_interview_session(
    session_id: str,
    user: AuthenticatedUser = Depends(get_required_current_user),
):
    """Cierra explícitamente una sesión activa y retorna el reporte post-mortem."""
    return await finish_session(user.id, session_id)
