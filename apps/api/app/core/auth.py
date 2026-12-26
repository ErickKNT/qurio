import asyncio
import logging
import threading
import time
from typing import Any, Dict, Optional
from pydantic import BaseModel, Field
from fastapi import Depends, Header, HTTPException, status
import jwt
from jwt import PyJWKClient, PyJWTError, ExpiredSignatureError

from app.core.config import settings

logger = logging.getLogger(__name__)


class AuthenticatedUser(BaseModel):
    id: str
    email: Optional[str] = None
    role: str = "authenticated"
    is_guest: bool = False
    app_metadata: Dict[str, Any] = Field(default_factory=dict)


# Cliente JWKS en memoria con caché de claves públicas de Supabase y cooldown anti cache-busting
_jwk_client: Optional[PyJWKClient] = None
_jwks_refresh_lock = threading.Lock()
_last_jwks_refresh_ts: float = 0.0
_known_kids: Dict[str, Any] = {}


def reset_jwks_cache_for_tests() -> None:
    """Limpia el estado de caché y cooldown de JWKS (solo para pruebas)."""
    global _jwk_client, _last_jwks_refresh_ts, _known_kids
    with _jwks_refresh_lock:
        _jwk_client = None
        _last_jwks_refresh_ts = 0.0
        _known_kids = {}


def get_jwk_client() -> PyJWKClient:
    global _jwk_client
    if _jwk_client is None:
        _jwk_client = PyJWKClient(
            settings.SUPABASE_JWKS_URL,
            cache_jwk_set=True,
            lifespan=3600,
            timeout=settings.JWKS_TIMEOUT_SECONDS,
        )
    return _jwk_client


def _resolve_es256_signing_key(token: str) -> Any:
    """
    Resuelve la clave pública ES256 de forma segura:
    - Si `kid` está en caché local, retorna sin tocar la red.
    - Si `kid` es desconocido y no ha pasado `JWKS_REFRESH_COOLDOWN_SECONDS`,
      rechaza de inmediato (previene cache-busting DoS contra Supabase JWKS).
    - Si ya pasó el cooldown, serializa la petición de red con lock y timeout.
    """
    global _last_jwks_refresh_ts
    headers = jwt.get_unverified_header(token)
    kid = headers.get("kid")

    if kid and kid in _known_kids:
        return _known_kids[kid]

    now = time.monotonic()
    if _last_jwks_refresh_ts > 0.0 and (now - _last_jwks_refresh_ts) < settings.JWKS_REFRESH_COOLDOWN_SECONDS:
        raise PyJWTError("KID desconocido durante ventana de cooldown de JWKS.")

    with _jwks_refresh_lock:
        if kid and kid in _known_kids:
            return _known_kids[kid]
        now = time.monotonic()
        if _last_jwks_refresh_ts > 0.0 and (now - _last_jwks_refresh_ts) < settings.JWKS_REFRESH_COOLDOWN_SECONDS:
            raise PyJWTError("KID desconocido durante ventana de cooldown de JWKS.")

        _last_jwks_refresh_ts = now
        client = get_jwk_client()
        signing_key = client.get_signing_key_from_jwt(token)
        if kid:
            _known_kids[kid] = signing_key.key
        return signing_key.key


def decode_jwt_token(token: str) -> dict:
    """
    Decodifica y valida rigurosamente un token JWT emitido por Supabase.
    Soporta claves asimétricas ES256 (vía JWKS) y HMAC HS256 (para tests/secreto simétrico).
    Valida firma, issuer, audience y fecha de expiración.
    """
    try:
        # 1. Leer encabezado del token sin verificar para identificar el algoritmo y kid
        unverified_headers = jwt.get_unverified_header(token)
        alg = unverified_headers.get("alg", "ES256")

        if alg == "ES256":
            key = _resolve_es256_signing_key(token)
        elif alg == "HS256":
            # Validación con secreto simétrico únicamente si se habilita de forma explícita (tests/legacy)
            if not settings.ALLOW_HS256_TOKENS or not settings.SUPABASE_JWT_SECRET:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="El algoritmo de firma no es compatible con la configuración actual del servidor.",
                )
            key = settings.SUPABASE_JWT_SECRET
        else:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Algoritmo de firma no admitido: {alg}",
            )

        # 2. Decodificar y verificar claims estándar
        payload = jwt.decode(
            token,
            key,
            algorithms=[alg],
            audience=settings.SUPABASE_JWT_AUDIENCE,
            issuer=settings.SUPABASE_JWT_ISSUER,
            options={"require": ["exp", "sub", "aud", "iss"]},
        )
        return payload

    except HTTPException:
        raise
    except ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="La sesión ha expirado. Por favor vuelve a iniciar sesión.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except (PyJWTError, Exception) as e:
        logger.warning(f"Error de validación JWT: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token de autenticación inválido o alterado.",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def decode_jwt_token_async(token: str) -> dict:
    """Ejecuta la validación JWT (incluida resolución JWKS bloqueante) fuera del event loop."""
    return await asyncio.to_thread(decode_jwt_token, token)


async def get_optional_current_user(
    authorization: Optional[str] = Header(None, alias="Authorization"),
) -> AuthenticatedUser:
    """
    Dependencia de FastAPI para obtener el usuario actual.
    Si no se proporciona encabezado Authorization, retorna una identidad de invitado (Guest).
    Si se proporciona, valida estrictamente el JWT de Supabase.
    """
    if not authorization or not authorization.strip():
        return AuthenticatedUser(
            id="guest",
            email=None,
            role="anon",
            is_guest=True,
        )

    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Encabezado de autorización con formato incorrecto. Debe ser: Bearer <token>",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = await decode_jwt_token_async(token)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="El token no contiene un identificador de usuario válido ('sub').",
            headers={"WWW-Authenticate": "Bearer"},
        )

    raw_app_metadata = payload.get("app_metadata")
    app_metadata = raw_app_metadata if isinstance(raw_app_metadata, dict) else {}

    return AuthenticatedUser(
        id=user_id,
        email=payload.get("email"),
        role=payload.get("role", "authenticated"),
        is_guest=False,
        app_metadata=app_metadata,
    )


# Alias semántico para dependencias que requieren usuario actual (invitado o autenticado)
get_current_user = get_optional_current_user


async def get_required_current_user(
    authorization: Optional[str] = Header(None, alias="Authorization"),
) -> AuthenticatedUser:
    """
    Dependencia que exige que el usuario esté autenticado con una identidad válida.
    Rechaza el modo invitado con un error HTTP 401.
    """
    user = await get_optional_current_user(authorization)
    if user.is_guest:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Esta operación requiere autenticación activa con Supabase.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


async def require_admin(
    user: AuthenticatedUser = Depends(get_current_user),
) -> AuthenticatedUser:
    """
    Dependencia autoritativa RBAC para rutas /api/v1/admin/*.
    Exige identidad autenticada (401 si es invitado) y rol 'admin'
    exclusivamente dentro del claim firmado app_metadata (403 si no).
    """
    if user.is_guest:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="AUTHENTICATION_REQUIRED",
            headers={"WWW-Authenticate": "Bearer"},
        )

    admin_role = (user.app_metadata or {}).get("role")
    if admin_role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="ADMIN_PRIVILEGES_REQUIRED",
        )

    return user
