-- ==============================================================================
-- Qurio: Módulo de Entrevistas Técnicas SQL (v1)
-- Script idempotente para ejecutar en el SQL Editor de Supabase Cloud.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.interview_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    template_id TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('in_progress', 'completed', 'expired')),
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    finished_at TIMESTAMPTZ,
    duration_seconds INT NOT NULL CHECK (duration_seconds > 0),
    elapsed_seconds INT NOT NULL DEFAULT 0 CHECK (elapsed_seconds >= 0),
    score INT NOT NULL DEFAULT 0 CHECK (score BETWEEN 0 AND 100),
    passed_count INT NOT NULL DEFAULT 0 CHECK (passed_count >= 0),
    total_challenges INT NOT NULL CHECK (total_challenges > 0)
);

CREATE TABLE IF NOT EXISTS public.interview_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES public.interview_sessions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    challenge_id TEXT NOT NULL,
    last_sql TEXT NOT NULL DEFAULT '',
    passed BOOLEAN NOT NULL DEFAULT FALSE,
    attempts_count INT NOT NULL DEFAULT 0 CHECK (attempts_count >= 0),
    failed_attempts INT NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
    first_attempt_at TIMESTAMPTZ,
    first_passed_at TIMESTAMPTZ,
    last_execution_ms NUMERIC(10, 2) NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (session_id, challenge_id)
);

CREATE INDEX IF NOT EXISTS idx_interview_sessions_user_started
    ON public.interview_sessions (user_id, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_interview_submissions_session
    ON public.interview_submissions (session_id);

ALTER TABLE public.interview_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_submissions ENABLE ROW LEVEL SECURITY;

-- Los usuarios autenticados pueden leer únicamente sus propias sesiones y envíos;
-- todas las escrituras y cálculos de tiempo/puntaje pasan por FastAPI (service_role).
DROP POLICY IF EXISTS "Users can view own interview sessions" ON public.interview_sessions;
CREATE POLICY "Users can view own interview sessions"
    ON public.interview_sessions
    FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own interview submissions" ON public.interview_submissions;
CREATE POLICY "Users can view own interview submissions"
    ON public.interview_submissions
    FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);
