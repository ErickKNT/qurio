import asyncio
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import Response

from app.core.auth import AuthenticatedUser, get_required_current_user
from app.core.config import settings
from app.core.rate_limit import get_client_ip, rate_limiter
from app.modules.certificates.pdf_generator import generate_certificate_pdf, generate_certificate_qr_svg
from app.modules.certificates.schemas import CertificateDTO, CertificateIssueRequest
from app.modules.certificates.service import (
    get_certificate_by_code,
    issue_certificate_for_user,
    list_user_certificates,
)

router = APIRouter(prefix="/certificates", tags=["Constancias"])

# Semáforo dedicado para limitar generación concurrente de PDF/QR (CPU-bound)
_cert_render_semaphore = asyncio.Semaphore(settings.CERTIFICATE_MAX_CONCURRENT)


async def _check_certificate_rate_limit(request: Request, scope: str) -> None:
    ip = get_client_ip(request)
    is_allowed, _, retry_after = await rate_limiter.check_and_increment(
        key=f"rl:cert:{scope}:ip:{ip}",
        max_requests=settings.CERTIFICATE_RATE_LIMIT_PER_MINUTE,
        window_seconds=60,
    )
    if not is_allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Demasiadas solicitudes de constancias. Espera {retry_after} segundos.",
            headers={"Retry-After": str(retry_after)},
        )


@router.post("/issue", response_model=CertificateDTO)
async def issue_certificate(
    payload: CertificateIssueRequest,
    request: Request,
    user: AuthenticatedUser = Depends(get_required_current_user),
):
    """Emite de forma idempotente una constancia verificable para el usuario autenticado."""
    await _check_certificate_rate_limit(request, "issue")
    return await issue_certificate_for_user(user=user, payload=payload)


@router.get("/me", response_model=List[CertificateDTO])
async def get_my_certificates(
    request: Request,
    user: AuthenticatedUser = Depends(get_required_current_user),
):
    """Lista las constancias emitidas del estudiante autenticado."""
    await _check_certificate_rate_limit(request, "me")
    return await list_user_certificates(user_id=user.id)


@router.get("/{verification_code}", response_model=CertificateDTO)
async def verify_certificate(verification_code: str, request: Request):
    """Endpoint público de verificación de constancia por código."""
    await _check_certificate_rate_limit(request, "verify")
    cert = await get_certificate_by_code(verification_code=verification_code)
    if not cert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No se encontró ninguna constancia verificada con el código '{verification_code}'.",
        )
    return cert


@router.get("/{verification_code}/pdf")
async def download_certificate_pdf(verification_code: str, request: Request):
    """Genera y descarga el archivo PDF oficial de la constancia verificada."""
    await _check_certificate_rate_limit(request, "pdf")
    cert = await get_certificate_by_code(verification_code=verification_code)
    if not cert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No se encontró ninguna constancia verificada con el código '{verification_code}'.",
        )

    try:
        await asyncio.wait_for(_cert_render_semaphore.acquire(), timeout=5.0)
    except asyncio.TimeoutError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="El servicio de generación de constancias está saturado. Intenta nuevamente en unos segundos.",
        )
    try:
        pdf_bytes = await asyncio.to_thread(generate_certificate_pdf, cert)
    finally:
        _cert_render_semaphore.release()

    filename = f"constancia-qurio-{cert.verification_code.lower()}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.get("/{verification_code}/qr.svg")
async def get_certificate_qr_svg(verification_code: str, request: Request):
    """Genera un código QR SVG vectorial apuntando a la URL pública canónica de verificación."""
    await _check_certificate_rate_limit(request, "qr")
    cert = await get_certificate_by_code(verification_code=verification_code)
    if not cert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No se encontró ninguna constancia verificada con el código '{verification_code}'.",
        )

    try:
        await asyncio.wait_for(_cert_render_semaphore.acquire(), timeout=5.0)
    except asyncio.TimeoutError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="El servicio de generación de códigos QR está saturado. Intenta nuevamente en unos segundos.",
        )
    try:
        svg_str = await asyncio.to_thread(generate_certificate_qr_svg, cert.verify_url)
    finally:
        _cert_render_semaphore.release()

    return Response(
        content=svg_str,
        media_type="image/svg+xml",
        headers={
            "Cache-Control": "public, max-age=3600, immutable",
            "Content-Security-Policy": "default-src 'none'; sandbox",
            "X-Content-Type-Options": "nosniff",
        },
    )
