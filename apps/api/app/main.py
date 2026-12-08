from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.modules.runner.service import sandbox_runner
from app.modules.runner.router import router as runner_router
from app.modules.admin.router import router as admin_router
from app.modules.certificates.router import router as certificates_router
from app.modules.interviews.router import router as interviews_router

# Configurar logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("qurio-api")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manejo del ciclo de vida de la aplicación: inicialización y cierre de conexiones."""
    logger.info("Iniciando Qurio API...")
    try:
        await sandbox_runner.initialize()
        logger.info("Pool de PostgreSQL Sandbox listo.")
    except Exception as e:
        logger.warning(
            f"No se pudo conectar al sandbox PostgreSQL durante el arranque: {e}. "
            "Se reintentará en la primera ejecución de consulta."
        )

    yield

    logger.info("Cerrando Qurio API...")
    await sandbox_runner.close()
    logger.info("Conexiones de PostgreSQL cerradas correctamente.")


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Motor de ejecución y evaluación semántica SQL para Qurio.",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# Configuración de CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_origin_regex=settings.CORS_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request, call_next):
    """Agrega cabeceras HTTP de endurecimiento de seguridad."""
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
    return response

# Incluir routers modulares
app.include_router(runner_router, prefix=settings.API_V1_PREFIX)
app.include_router(admin_router, prefix=settings.API_V1_PREFIX)
app.include_router(certificates_router, prefix=settings.API_V1_PREFIX)
app.include_router(interviews_router, prefix=settings.API_V1_PREFIX)


@app.get("/", tags=["General"])
async def root():
    return {
        "name": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "docs": "/docs",
        "health": f"{settings.API_V1_PREFIX}/health",
    }
