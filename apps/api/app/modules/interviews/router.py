from typing import List
from fastapi import APIRouter, Depends, Request

from app.core.auth import AuthenticatedUser, get_required_current_user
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
    client_ip = request.client.host if request.client else "unknown"
    return await run_session_query(user.id, session_id, payload.challenge_id, payload.sql, client_ip)


@router.post("/sessions/{session_id}/submit", response_model=InterviewSubmitResponse)
async def submit_interview_challenge(
    session_id: str,
    payload: InterviewQueryRequest,
    request: Request,
    user: AuthenticatedUser = Depends(get_required_current_user),
):
    """Evalúa semánticamente un reto de la entrevista y auto-cierra al aprobar los 3."""
    client_ip = request.client.host if request.client else "unknown"
    return await submit_session_challenge(user.id, session_id, payload.challenge_id, payload.sql, client_ip)


@router.post("/sessions/{session_id}/finish", response_model=InterviewSessionDetail)
async def finish_interview_session(
    session_id: str,
    user: AuthenticatedUser = Depends(get_required_current_user),
):
    """Cierra explícitamente una sesión activa y retorna el reporte post-mortem."""
    return await finish_session(user.id, session_id)
