import logging
from fastapi import APIRouter, Depends, HTTPException, status
import httpx
from pydantic import BaseModel

from app.core.auth import AuthenticatedUser, get_required_current_user
from app.core.config import settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/account", tags=["Account"])


class DeleteAccountResponse(BaseModel):
    deleted: bool
    user_id: str
    message: str


async def _delete_supabase_user(user_id: str) -> None:
    """Elimina la cuenta en Supabase Auth Admin API usando service_role."""
    url = f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1/admin/users/{user_id}"
    headers = {
        "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
    }
    async with httpx.AsyncClient(timeout=8.0) as client:
        resp = await client.delete(url, headers=headers)
        if resp.status_code not in (200, 204):
            logger.error(
                f"Fallo al auto-eliminar cuenta {user_id} en Supabase Auth ({resp.status_code}): {resp.text[:200]}"
            )
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="No se pudo completar la eliminación de la cuenta en el proveedor de autenticación.",
            )


@router.delete("/me", response_model=DeleteAccountResponse)
async def delete_my_account(
    current_user: AuthenticatedUser = Depends(get_required_current_user),
):
    """Permite al usuario autenticado eliminar permanentemente su propia cuenta."""
    if current_user.app_metadata.get("role") == "admin":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Las cuentas de administrador no pueden auto-eliminarse desde el perfil.",
        )

    if not settings.SUPABASE_URL or not settings.SUPABASE_SERVICE_ROLE_KEY:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="El servicio de eliminación de cuentas no está configurado.",
        )

    await _delete_supabase_user(current_user.id)
    logger.info(f"Usuario {current_user.id} eliminó su propia cuenta.")

    return DeleteAccountResponse(
        deleted=True,
        user_id=current_user.id,
        message="Tu cuenta ha sido eliminada permanentemente.",
    )
