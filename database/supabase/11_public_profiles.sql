-- ==============================================================================
-- Qurio: Perfiles Públicos Opt-In (/u/:slug)
-- Script idempotente para ejecutar en el SQL Editor de Supabase Cloud.
-- Mantiene intactas las políticas RLS estrictas: NO abre lectura pública sobre
-- public.user_profiles ni sobre tablas de progreso/intentos. El acceso público
-- se sirve exclusivamente vía FastAPI (service_role) con DTO filtrado.
-- ==============================================================================

ALTER TABLE public.user_profiles
    ADD COLUMN IF NOT EXISTS is_public_profile BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.user_profiles
    ADD COLUMN IF NOT EXISTS public_slug VARCHAR(40);

-- Índice único case-insensitive parcial (permite múltiples NULL mientras el perfil es privado)
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_profiles_public_slug_lower
    ON public.user_profiles (LOWER(public_slug))
    WHERE public_slug IS NOT NULL;

-- Constraint CHECK idempotente para validar formato URL-safe del slug público
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'chk_user_profiles_public_slug_format'
          AND conrelid = 'public.user_profiles'::regclass
    ) THEN
        ALTER TABLE public.user_profiles
            ADD CONSTRAINT chk_user_profiles_public_slug_format
            CHECK (
                public_slug IS NULL
                OR (
                    public_slug ~ '^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?$'
                    AND public_slug NOT LIKE '%--%'
                )
            );
    END IF;
END
$$;
