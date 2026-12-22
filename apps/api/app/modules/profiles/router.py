from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.core.auth import AuthenticatedUser, get_required_current_user
from app.core.rate_limit import rate_limiter
from app.modules.profiles.schemas import (
    ProfileSharingSettingsDTO,
    ProfileSharingUpdateRequest,
    PublicProfileDTO,
)
from app.modules.profiles.service import (
    get_my_sharing_settings,
    get_public_profile_by_slug,
    update_my_sharing_settings,
)

router = APIRouter(prefix="/profiles", tags=["Perfiles Públicos"])


def _origin_from_request(request: Request) -> str:
    origin = request.headers.get("origin")
    if origin:
        return origin.rstrip("/")
    return "http://localhost:5173"


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


@router.get("/me/sharing", response_model=ProfileSharingSettingsDTO)
async def read_my_profile_sharing(
    request: Request,
    user: AuthenticatedUser = Depends(get_required_current_user),
):
    """Obtiene la configuración actual de enlace público del usuario autenticado."""
    return await get_my_sharing_settings(
        user=user,
        default_base_url=_origin_from_request(request),
    )


@router.patch("/me/sharing", response_model=ProfileSharingSettingsDTO)
async def update_my_profile_sharing(
    payload: ProfileSharingUpdateRequest,
    request: Request,
    user: AuthenticatedUser = Depends(get_required_current_user),
):
    """Activa, desactiva o actualiza el enlace público opt-in del usuario autenticado."""
    return await update_my_sharing_settings(
        user=user,
        payload=payload,
        default_base_url=_origin_from_request(request),
    )


@router.get("/public/{slug}", response_model=PublicProfileDTO)
async def read_public_profile(slug: str, request: Request):
    """Devuelve el portafolio público de avance para un slug activo (sin correo ni consultas SQL)."""
    allowed, _, retry_after = await rate_limiter.check_and_increment(
        key=f"rl:public-profile:{_client_ip(request)}",
        max_requests=60,
        window_seconds=60,
    )
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Demasiadas solicitudes. Intenta de nuevo en unos segundos.",
            headers={"Retry-After": str(retry_after)},
        )

    profile = await get_public_profile_by_slug(
        raw_slug=slug,
        default_base_url=_origin_from_request(request),
    )
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Perfil público no encontrado.",
        )
    return profile
