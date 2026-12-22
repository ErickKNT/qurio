import asyncio
from contextlib import asynccontextmanager, suppress
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.rate_limit import rate_limiter
from app.core.system_state import system_state
from app.modules.runner.service import sandbox_runner
from app.modules.runner.router import router as runner_router
from app.modules.admin.router import router as admin_router
from app.modules.certificates.router import router as certificates_router
from app.modules.interviews.router import router as interviews_router
from app.modules.account.router import router as account_router
from app.modules.profiles.router import router as profiles_router

# Configurar logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("qurio-api")


async def _rate_limit_cleanup_loop() -> None:
    """Tarea periódica en segundo plano para liberar claves expiradas del rate limiter."""
    interval = max(30, int(settings.RATE_LIMIT_CLEANUP_INTERVAL_SECONDS))
    while True:
        await asyncio.sleep(interval)
        try:
            await rate_limiter.cleanup_expired()
        except Exception as exc:
            logger.warning(f"Error limpiando claves expiradas de rate limiting: {exc}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manejo del ciclo de vida de la aplicación: inicialización y cierre de conexiones."""
    logger.info("Iniciando Qurio API...")
    try:
        await system_state.load_from_supabase()
    except Exception as exc:
        logger.warning(f"No se pudo cargar el estado operativo persistido al iniciar: {exc}")

    try:
        await sandbox_runner.initialize()
        logger.info("Pool de PostgreSQL Sandbox listo.")
    except Exception as e:
        logger.warning(
            f"No se pudo conectar al sandbox PostgreSQL durante el arranque: {e}. "
            "Se reintentará en la primera ejecución de consulta."
        )

    cleanup_task = asyncio.create_task(_rate_limit_cleanup_loop())

    try:
        yield
    finally:
        cleanup_task.cancel()
        with suppress(asyncio.CancelledError):
            await cleanup_task
        logger.info("Cerrando Qurio API...")
        await sandbox_runner.close()
        logger.info("Conexiones de PostgreSQL cerradas correctamente.")


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Motor de ejecución y evaluación semántica SQL para Qurio.",
    lifespan=lifespan,
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
    openapi_url="/openapi.json" if settings.DEBUG else None,
)

# Configuración de CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_origin_regex=settings.CORS_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Requested-With"],
)


@app.middleware("http")
async def add_security_headers(request, call_next):
    """Agrega cabeceras HTTP de endurecimiento de seguridad."""
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
    forwarded_proto = (request.headers.get("x-forwarded-proto") or "").split(",")[0].strip().lower()
    if request.url.scheme == "https" or forwarded_proto == "https":
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response

# Incluir routers modulares
app.include_router(runner_router, prefix=settings.API_V1_PREFIX)
app.include_router(admin_router, prefix=settings.API_V1_PREFIX)
app.include_router(certificates_router, prefix=settings.API_V1_PREFIX)
app.include_router(interviews_router, prefix=settings.API_V1_PREFIX)
app.include_router(account_router, prefix=settings.API_V1_PREFIX)
app.include_router(profiles_router, prefix=settings.API_V1_PREFIX)


@app.get("/", tags=["General"])
async def root():
    return {
        "name": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "docs": "/docs",
        "health": f"{settings.API_V1_PREFIX}/health",
    }
