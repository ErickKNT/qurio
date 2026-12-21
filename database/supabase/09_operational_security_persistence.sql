-- ============================================================================
-- Qurio: Persistencia de Estado Operativo y Auditoría de Seguridad AST
-- Migración: 09_operational_security_persistence.sql
-- Acceso exclusivo vía service_role (backend FastAPI).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.system_operational_state (
    id TEXT PRIMARY KEY DEFAULT 'default',
    is_maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
    maintenance_message TEXT NOT NULL DEFAULT 'La plataforma se encuentra en mantenimiento programado. La ejecución de consultas SQL está temporalmente deshabilitada.',
    exercise_status_overrides JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_by TEXT
);

INSERT INTO public.system_operational_state (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.security_audit_logs (
    id BIGSERIAL PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    client_ip TEXT NOT NULL DEFAULT 'unknown',
    user_id TEXT NOT NULL DEFAULT 'guest',
    rule_violated TEXT NOT NULL,
    submitted_sql_snippet TEXT NOT NULL,
    blocked_node TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_security_audit_logs_created_at
    ON public.security_audit_logs (created_at DESC);

ALTER TABLE public.system_operational_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_audit_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.system_operational_state FROM anon, authenticated;
REVOKE ALL ON public.security_audit_logs FROM anon, authenticated;
