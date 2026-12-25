-- ==============================================================================
-- Qurio: Migración 12 — Modalidad cognitiva de ejercicios (write/debug/complete)
-- Idempotente y compatible con progreso previo.
-- ==============================================================================

ALTER TABLE public.exercises
    ADD COLUMN IF NOT EXISTS exercise_type TEXT NOT NULL DEFAULT 'write';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'exercises_exercise_type_check'
          AND conrelid = 'public.exercises'::regclass
    ) THEN
        ALTER TABLE public.exercises
            ADD CONSTRAINT exercises_exercise_type_check
            CHECK (exercise_type IN ('write', 'debug', 'complete'));
    END IF;
END $$;

COMMENT ON COLUMN public.exercises.exercise_type IS
    'Modalidad cognitiva del reto: write (escribir desde cero), debug (corregir error semántico), complete (completación guiada).';
