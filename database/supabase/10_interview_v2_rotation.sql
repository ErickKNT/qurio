-- ==============================================================================
-- Qurio: Entrevistas Técnicas SQL v2 — Rotación de retos por sesión
-- Script idempotente para ejecutar en el SQL Editor de Supabase Cloud.
-- Retrocompatible con sesiones v1 (challenge_ids NULL).
-- ==============================================================================

ALTER TABLE public.interview_sessions
    ADD COLUMN IF NOT EXISTS challenge_ids JSONB;
