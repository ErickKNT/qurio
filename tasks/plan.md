# Implementation Plan: Módulo de Entrevistas Técnicas SQL (v1)

**Fecha:** 2026-11-27  
**Rama Sugerida:** `feat/technical-interviews-v1`  
**Spec Vinculada:** [`docs/SPEC-entrevistas-tecnicas.md`](../docs/SPEC-entrevistas-tecnicas.md)  
**Metodología:** [`planning-and-task-breakdown`](../.agents/skills/planning-and-task-breakdown/SKILL.md)  

---

## Overview

Implementar la **v1 del Módulo de Entrevistas Técnicas (`/interviews`)** en Qurio: un simulador cronometrado 100% determinista de *live-coding* SQL con **3 simulacros por seniority** (*Junior* 30 min, *Mid* 40 min, *Senior* 45 min; 3 retos exclusivos por sesión = **9 casos nuevos**) sobre un esquema aislado de 6 tablas SaaS B2B (`interview_saas`) dentro del PostgreSQL 16 Sandbox. Incluye control de reloj en servidor, recuperación de sesión tras recarga, bloqueo de ayudas durante la prueba, auto-cierre al aprobar los 3 retos y reporte post-mortem con calificación simple, tiempo empleado, intentos fallidos y soluciones de referencia.

---

## Architecture Decisions

1. **Esquema aislado `interview_saas` en el mismo PostgreSQL 16 Sandbox:**
   * Se crea `database/sandbox/interview_saas_seed.sql` dentro del contenedor actual (`512MB RAM`), con permisos estrictos de solo lectura (`SELECT`) para `readonly_student`.
   * `SandboxRunner.execute_query` recibe `target_schema: str = "public"` validado contra `ALLOWED_SANDBOX_SCHEMAS = {"public", "interview_saas"}` y ejecuta `SET LOCAL search_path TO interview_saas;` para aislar las entrevistas del esquema de e-commerce.
2. **Persistencia y reloj autoritativo en FastAPI (`service_role`) + RLS `SELECT` en Supabase:**
   * `public.interview_sessions` y `public.interview_submissions` permiten solo `SELECT` propio (`auth.uid() = user_id`) vía RLS; toda creación, envío, auto-expiración y cálculo de `score` ocurre exclusivamente en FastAPI.
3. **Auto-cierre al aprobar los 3 retos:**
   * Cuando `POST /api/v1/interviews/sessions/{id}/submit` detecta `passed_count == total_challenges`, marca `status = 'completed'`, `score = 100`, fija `finished_at` y `elapsed_seconds`, y retorna `session_completed: true` junto con el reporte post-mortem.
4. **Calificación simple + feedback determinista de tiempo e intentos fallidos:**
   * `score = round(passed_count / total_challenges * 100)` (`0 / 33 / 67 / 100`), acompañado de `elapsed_seconds`, tiempo por reto (`first_attempt_at` → `first_passed_at`) y `failed_attempts` en el reporte post-mortem.
5. **Parametrización de `sqlCompleter.ts` para `interview_saas`:**
   * `MonacoEditorPanel` y `sqlCompleter.ts` aceptan `schemaTables` opcional para autocompletar las 6 tablas de `interview_saas` sin acoplarse al `ECOMMERCE_TABLES_SCHEMA` estático.
6. **Atomic Design Pragmático (`AGENTS.md`):**
   * Nuevas moléculas (`InterviewTemplateCard`, `InterviewTimerBadge`, `InterviewChallengeStepper`, `InterviewHistoryTable`) y organismos (`InterviewsLobbyView`, `InterviewSessionWorkspace`, `InterviewPostMortemView`) conectados en `App.tsx` bajo `/interviews`.

---

## Task List

### Phase 1: Fundación de Datos y Aislamiento en Sandbox
- [ ] **Task 1:** Crear esquema `interview_saas` (6 tablas SaaS B2B + seed determinista) en `database/sandbox/interview_saas_seed.sql` y montarlo en `docker-compose.yml`.
- [ ] **Task 2:** Añadir `target_schema` con allowlist `{"public", "interview_saas"}` en `SandboxRunner.execute_query` (`apps/api/app/modules/runner/service.py`) y pruebas de aislamiento en `apps/api/tests/test_security.py`.
- [ ] **Task 3:** Crear script SQL idempotente `database/supabase/08_technical_interviews.sql` (`interview_sessions`, `interview_submissions`, índices y políticas RLS).

### Checkpoint 1: Fundación de Datos y Sandbox
- [ ] Esquema `interview_saas` cargado y accesible solo en modo `SELECT`; `test_security.py` pasando al 100%.

### Phase 2: Catálogo de 9 Casos y Motor Backend (`/api/v1/interviews/*`)
- [ ] **Task 4:** Crear `catalog.py` (3 templates + 9 retos exclusivos con `solution_query` y explicación) y `schemas.py` en `apps/api/app/modules/interviews/`.
- [ ] **Task 5:** Implementar `service.py` (reloj en servidor, máximo 1 sesión `in_progress`, evaluación semántica, auto-cierre al aprobar 3 retos, feedback de tiempo/intentos fallidos y confidencialidad de soluciones).
- [ ] **Task 6:** Implementar `router.py`, registrar en `apps/api/app/main.py` y crear suite `apps/api/tests/test_interviews.py`.

### Checkpoint 2: Backend y Motor de Entrevistas
- [ ] Los 9 retos pasan contra `interview_saas` en sandbox; `pytest apps/api/tests/` completo en verde.

### Phase 3: Frontend — Lobby, Workspace Cronometrado y Post-Mortem
- [ ] **Task 7:** Parametrizar `sqlCompleter.ts` / `MonacoEditorPanel` con `schemaTables`, agregar ruta `/interviews` (`types/index.ts`, `routing.ts`, `useAppRouter.ts`, `SidebarNav.tsx`) y crear `apps/web/src/lib/interviewApi.ts`.
- [ ] **Task 8:** Crear hook `useInterviewSession.ts` (ticker sincronizado con `expires_at`, recuperación tras recarga, bloqueo de `⌘K`) y moléculas (`InterviewTemplateCard`, `InterviewTimerBadge`, `InterviewChallengeStepper`, `InterviewHistoryTable`).
- [ ] **Task 9:** Crear organismos `InterviewsLobbyView`, `InterviewSessionWorkspace`, `InterviewPostMortemView` e integrarlos en `App.tsx`.

### Checkpoint 3: Flujo End-to-End en Frontend
- [ ] Flujo completo `/interviews` (lobby → sesión → pruebas/envíos → auto-cierre / expiración → post-mortem) compilando sin errores TypeScript.

### Phase 4: Pruebas Frontend, Documentación y Cierre
- [ ] **Task 10:** Crear `apps/web/src/tests/interviews.test.tsx`, correr suite completa (`pytest`, `vitest`, `build`), actualizar `docs/BITACORA.md` y ejecutar `python -m graphify update .`.

### Checkpoint 4: Cierre y Revisión Final
- [ ] Todos los criterios de éxito de `docs/SPEC-entrevistas-tecnicas.md` verificados y listos para revisión.

---

## Risks and Mitigations

| Risk | Impact | Mitigation |
| :--- | :---: | :--- |
| Fuga de tablas de `public` durante entrevista | High | Allowlist `ALLOWED_SANDBOX_SCHEMAS` + `SET LOCAL search_path TO interview_saas;` sin `public` y prueba dedicada en `test_security.py`. |
| Desfase de reloj entre cliente y servidor | Med | `expires_at` calculado y validado en servidor; `submit`/`run` retornan `409` al expirar; el ticker del cliente solo visualiza `expires_at - now()`. |
| Autocompletado de Monaco acoplado a `ecommerce` | Med | Parametrizar `schemaTables` opcional en `sqlCompleter.ts` y `MonacoEditorPanel` manteniendo compatibilidad retroactiva. |
| Migración manual pendiente en Supabase Cloud | Med | Entregar `database/supabase/08_technical_interviews.sql` 100% idempotente y validado antes de ejecutarlo en Cloud. |
| Casos de entrevista poco discriminantes | Med | Validar en `test_interviews.py` que las 9 `solution_query` devuelven filas no vacías y difieren de errores comunes (ej. sin `IS NULL` o sin filtro en `ON`). |
