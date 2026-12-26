-- ==============================================================================
-- Qurio: Remediación de Seguridad y Estabilidad P0 (DB-01 y DB-02)
-- Migración: 13_p0_security_hardening.sql
-- Script idempotente para ejecutar en Supabase Cloud (NO ejecutado automáticamente).
--
-- Incluye:
--   1. DB-01: Endurecimiento de public.handle_new_user() (SECURITY DEFINER +
--      SET search_path = '') con sanitización de caracteres, truncamiento seguro
--      y resolución determinista de colisiones de username.
--   2. DB-02: Revocación explícita de privilegios de tabla/secuencia (incluyendo
--      TRUNCATE, que omite RLS) desde PUBLIC, anon y authenticated en tablas
--      creadas tras la migración 03.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. DB-01: Trigger public.handle_new_user() seguro y resiliente a colisiones
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_raw_base TEXT;
    v_sanitized_base TEXT;
    v_display_name TEXT;
    v_avatar_url TEXT;
    v_candidate TEXT;
    v_id_suffix TEXT;
    v_attempt INT := 0;
BEGIN
    v_raw_base := COALESCE(
        NULLIF(pg_catalog.btrim(NEW.raw_user_meta_data->>'username'), ''),
        NULLIF(pg_catalog.split_part(COALESCE(NEW.email, ''), '@', 1), ''),
        'user'
    );

    -- Conservar solo [a-z0-9_], colapsar guiones bajos y truncar a <= 42 chars
    -- para garantizar espacio suficiente al sufijo único (total <= 50 chars).
    v_sanitized_base := pg_catalog.lower(v_raw_base);
    v_sanitized_base := pg_catalog.regexp_replace(v_sanitized_base, '[^a-z0-9_]+', '_', 'g');
    v_sanitized_base := pg_catalog.btrim(v_sanitized_base, '_');
    IF v_sanitized_base = '' THEN
        v_sanitized_base := 'user';
    END IF;
    v_sanitized_base := pg_catalog.left(v_sanitized_base, 42);

    v_display_name := pg_catalog.left(
        COALESCE(
            NULLIF(pg_catalog.btrim(NEW.raw_user_meta_data->>'display_name'), ''),
            NULLIF(pg_catalog.split_part(COALESCE(NEW.email, ''), '@', 1), ''),
            v_sanitized_base
        ),
        100
    );

    v_avatar_url := NULLIF(pg_catalog.btrim(NEW.raw_user_meta_data->>'avatar_url'), '');
    v_id_suffix := pg_catalog.substr(pg_catalog.replace(NEW.id::TEXT, '-', ''), 1, 6);

    v_candidate := v_sanitized_base;
    LOOP
        BEGIN
            INSERT INTO public.user_profiles (id, username, display_name, avatar_url)
            VALUES (NEW.id, v_candidate, v_display_name, v_avatar_url);
            EXIT;
        EXCEPTION
            WHEN unique_violation THEN
                -- Si el propio id ya existe, evitar bucle infinito
                IF EXISTS (SELECT 1 FROM public.user_profiles WHERE id = NEW.id) THEN
                    EXIT;
                END IF;
                v_attempt := v_attempt + 1;
                IF v_attempt = 1 THEN
                    v_candidate := pg_catalog.left(v_sanitized_base, 42) || '_' || v_id_suffix;
                ELSIF v_attempt <= 20 THEN
                    v_candidate := pg_catalog.left(v_sanitized_base, 39) || '_' || v_id_suffix || v_attempt::TEXT;
                ELSE
                    RAISE;
                END IF;
        END;
    END LOOP;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ------------------------------------------------------------------------------
-- 2. DB-02: Revocación explícita de privilegios excesivos (incluye TRUNCATE)
-- ------------------------------------------------------------------------------
DO $$
DECLARE
    v_tbl TEXT;
    v_user_select_tables TEXT[] := ARRAY[
        'user_certificates',
        'interview_sessions',
        'interview_submissions'
    ];
    v_service_only_tables TEXT[] := ARRAY[
        'system_operational_state',
        'security_audit_logs'
    ];
BEGIN
    -- Tablas con lectura propia por RLS para usuarios autenticados (cero escritura cliente)
    FOREACH v_tbl IN ARRAY v_user_select_tables LOOP
        IF pg_catalog.to_regclass('public.' || v_tbl) IS NOT NULL THEN
            EXECUTE pg_catalog.format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', v_tbl);
            EXECUTE pg_catalog.format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated', v_tbl);
            EXECUTE pg_catalog.format('GRANT SELECT ON TABLE public.%I TO authenticated', v_tbl);
            EXECUTE pg_catalog.format('GRANT ALL ON TABLE public.%I TO service_role', v_tbl);
        END IF;
    END LOOP;

    -- Tablas operativas / auditoría: acceso exclusivo a service_role
    FOREACH v_tbl IN ARRAY v_service_only_tables LOOP
        IF pg_catalog.to_regclass('public.' || v_tbl) IS NOT NULL THEN
            EXECUTE pg_catalog.format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', v_tbl);
            EXECUTE pg_catalog.format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated', v_tbl);
            EXECUTE pg_catalog.format('GRANT ALL ON TABLE public.%I TO service_role', v_tbl);
        END IF;
    END LOOP;

    -- Secuencia de security_audit_logs: sin privilegios para clientes ni PUBLIC
    IF pg_catalog.to_regclass('public.security_audit_logs_id_seq') IS NOT NULL THEN
        EXECUTE 'REVOKE ALL ON SEQUENCE public.security_audit_logs_id_seq FROM PUBLIC, anon, authenticated';
        EXECUTE 'GRANT USAGE, SELECT ON SEQUENCE public.security_audit_logs_id_seq TO service_role';
    END IF;
END;
$$;

-- ------------------------------------------------------------------------------
-- 3. Consultas de verificación para staging / Supabase Cloud (solo lectura)
-- ------------------------------------------------------------------------------
-- SELECT proname, prosecdef, proconfig
-- FROM pg_proc
-- WHERE pronamespace = 'public'::regnamespace AND proname = 'handle_new_user';
--
-- SELECT
--     t.tbl,
--     r.rol,
--     p.priv,
--     has_table_privilege(r.rol, 'public.' || t.tbl, p.priv) AS allowed
-- FROM unnest(ARRAY[
--     'user_certificates', 'interview_sessions', 'interview_submissions',
--     'system_operational_state', 'security_audit_logs'
-- ]) AS t(tbl)
-- CROSS JOIN unnest(ARRAY['public', 'anon', 'authenticated']) AS r(rol)
-- CROSS JOIN unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) AS p(priv)
-- ORDER BY t.tbl, r.rol, p.priv;
--
-- SELECT
--     r.rol,
--     has_sequence_privilege(r.rol, 'public.security_audit_logs_id_seq', 'USAGE') AS can_use,
--     has_sequence_privilege(r.rol, 'public.security_audit_logs_id_seq', 'SELECT') AS can_select
-- FROM unnest(ARRAY['public', 'anon', 'authenticated', 'service_role']) AS r(rol);
