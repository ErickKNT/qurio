from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field
from typing import List, Optional


class Settings(BaseSettings):
    PROJECT_NAME: str = "Qurio API"
    VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"
    DEBUG: bool = False

    # PostgreSQL Sandbox (Docker Isolated Instance)
    SANDBOX_DB_HOST: str = "localhost"
    SANDBOX_DB_PORT: int = 5433
    SANDBOX_DB_NAME: str = "ecommerce_sandbox"
    SANDBOX_DB_USER: str = "readonly_student"
    SANDBOX_DB_PASSWORD: str = "student_safe_pass"
    SANDBOX_ADMIN_DB_USER: Optional[str] = None
    SANDBOX_ADMIN_DB_PASSWORD: Optional[str] = None
    SANDBOX_STATEMENT_TIMEOUT_MS: int = 2000
    SANDBOX_MAX_CONNECTIONS: int = 20
    SANDBOX_MAX_ROWS: int = 1000
    MAX_SQL_LENGTH: int = 16000
    MAX_CELL_BYTES: int = 4096
    MAX_RESPONSE_BYTES: int = 2_097_152

    # URL pública canónica de la app (usada para enlaces de verificación PDF/QR)
    PUBLIC_APP_URL: str = "http://localhost:5173"

    # Supabase (App DB & Auth)
    SUPABASE_URL: str = Field(default="https://bfvgqxfzftumwrleacof.supabase.co", description="Supabase Project URL")
    SUPABASE_ANON_KEY: str = Field(default="", description="Supabase Anon/Public Key")
    SUPABASE_SERVICE_ROLE_KEY: str = Field(default="", description="Supabase Service Role Key (Admin)")
    SUPABASE_JWT_AUDIENCE: str = "authenticated"
    SUPABASE_JWT_SECRET: str = Field(default="", description="Optional symmetric secret for HMAC / local tests")
    ALLOW_HS256_TOKENS: bool = False
    JWKS_REFRESH_COOLDOWN_SECONDS: int = 30
    JWKS_TIMEOUT_SECONDS: float = 5.0

    @property
    def SUPABASE_JWKS_URL(self) -> str:
        return f"{self.SUPABASE_URL.rstrip('/')}/auth/v1/.well-known/jwks.json"

    @property
    def SUPABASE_JWT_ISSUER(self) -> str:
        return f"{self.SUPABASE_URL.rstrip('/')}/auth/v1"

    # Rate Limiting & Concurrency Guard
    RATE_LIMIT_GUEST_PER_MINUTE: int = 20
    RATE_LIMIT_AUTH_PER_MINUTE: int = 120
    RATE_LIMIT_CLEANUP_INTERVAL_SECONDS: int = 300
    CERTIFICATE_RATE_LIMIT_PER_MINUTE: int = 30
    CERTIFICATE_MAX_CONCURRENT: int = 4
    MAX_CONCURRENT_QUERIES: int = 10
    TRUSTED_PROXIES: List[str] = ["127.0.0.1", "::1"]

    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
    ]
    CORS_ORIGIN_REGEX: Optional[str] = None

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
