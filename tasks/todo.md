# Task List: Módulo de Entrevistas Técnicas SQL (v1)

**Plan:** [`tasks/plan.md`](plan.md)  
**Spec:** [`docs/SPEC-entrevistas-tecnicas.md`](../docs/SPEC-entrevistas-tecnicas.md)  

---

## Phase 1: Fundación de Datos y Aislamiento en Sandbox

### Task 1: Crear esquema `interview_saas` y seed determinista en Docker Sandbox
**Description:** Diseñar e implementar las 6 tablas SaaS B2B (`cuentas`, `planes`, `suscripciones`, `facturas_saas`, `eventos_uso`, `tickets_soporte`) con datos deterministas y permisos `SELECT` exclusivos para `readonly_student` en `database/sandbox/interview_saas_seed.sql`, montándolo en `docker-compose.yml`.

**Acceptance criteria:**
- [ ] El esquema `interview_saas` contiene las 6 tablas con PK/FK, `CHECK` constraints y valores `NULL` realistas (`account_manager`, `fecha_fin`, `fecha_pago`, `resuelto_en`).
- [ ] `readonly_student` tiene `USAGE` y `SELECT` sobre `interview_saas`, sin permisos de escritura ni `CREATE`.
- [ ] `docker-compose.yml` monta el script en `/docker-entrypoint-initdb.d/`.

**Verification:**
- [ ] Manual check: Levantar/recrear el sandbox y ejecutar `SELECT COUNT(*) FROM interview_saas.cuentas;` con `readonly_student`.

**Dependencies:** None

**Files likely touched:**
- `database/sandbox/interview_saas_seed.sql`
- `docker-compose.yml`

**Estimated scope:** Small (2 files)

---

### Task 2: Soporte `target_schema` con allowlist en `SandboxRunner`
**Description:** Extender `SandboxRunner.execute_query` en `apps/api/app/modules/runner/service.py` para aceptar `target_schema: str = "public"` validado contra `ALLOWED_SANDBOX_SCHEMAS = {"public", "interview_saas"}` y aplicar `SET LOCAL search_path TO {target_schema};` en transacciones `READ_ONLY`.

**Acceptance criteria:**
- [ ] `target_schema` distinto a `"public"` o `"interview_saas"` es rechazado con error explícito.
- [ ] Con `target_schema="interview_saas"`, `SELECT * FROM clientes` (tabla de `public`) falla con `UndefinedTableError`.
- [ ] Las ejecuciones existentes de `public` conservan exactamente su comportamiento actual.

**Verification:**
- [ ] Tests pass: `pytest apps/api/tests/test_security.py -v`

**Dependencies:** Task 1

**Files likely touched:**
- `apps/api/app/modules/runner/service.py`
- `apps/api/tests/test_security.py`

**Estimated scope:** Small (2 files)

---

### Task 3: Script SQL idempotente para Supabase (`08_technical_interviews.sql`)
**Description:** Crear `database/supabase/08_technical_interviews.sql` con las tablas `public.interview_sessions` y `public.interview_submissions` (incluyendo `elapsed_seconds`, `failed_attempts`, `first_attempt_at`), índices y políticas RLS de solo lectura propia (`auth.uid() = user_id`).

**Acceptance criteria:**
- [ ] El script es 100% idempotente (`CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`, `DROP POLICY IF EXISTS`).
- [ ] `UNIQUE (session_id, challenge_id)` y restricciones `CHECK` de `status` y `score` están definidas.
- [ ] RLS habilitado en ambas tablas permitiendo `SELECT` propio a `authenticated`.

**Verification:**
- [ ] Manual check: Validar sintaxis SQL del script en PostgreSQL local sin errores.

**Dependencies:** None

**Files likely touched:**
- `database/supabase/08_technical_interviews.sql`

**Estimated scope:** Small (1 file)

---

### Checkpoint: After Tasks 1–3
- [ ] `pytest apps/api/tests/test_security.py -v` pasa al 100%.
- [ ] Esquema `interview_saas` operativo en el sandbox Docker.
- [ ] Script `08_technical_interviews.sql` listo para aplicar en Supabase Cloud.

---

## Phase 2: Catálogo de 9 Casos y Motor Backend (`/api/v1/interviews/*`)

### Task 4: Catálogo de 3 simulacros / 9 retos y esquemas Pydantic
**Description:** Crear `apps/api/app/modules/interviews/catalog.py` con los 3 simulacros (`junior-sql` 30m, `mid-analytics` 40m, `senior-engineering` 45m), los 9 retos exclusivos (`int-jr-01`..`int-sr-03`) y sus `solution_query` + explicaciones, junto con los modelos Pydantic en `schemas.py`.

**Acceptance criteria:**
- [ ] Los 9 retos tienen `challenge_id`, enunciado claro, esquema de salida esperado, `solution_query` y explicación post-mortem.
- [ ] `schemas.py` define contratos tipados para templates, inicio/detalle de sesión, `run`, `submit` (con `session_completed`) y reporte post-mortem (incluyendo `elapsed_seconds` y `failed_attempts`).

**Verification:**
- [ ] Tests pass: Importación limpia y validación de modelos sin errores.

**Dependencies:** Task 1

**Files likely touched:**
- `apps/api/app/modules/interviews/__init__.py`
- `apps/api/app/modules/interviews/catalog.py`
- `apps/api/app/modules/interviews/schemas.py`

**Estimated scope:** Medium (3 files)

---

### Task 5: Servicio de sesiones, reloj en servidor, auto-cierre y post-mortem
**Description:** Implementar `apps/api/app/modules/interviews/service.py` gestionando creación/reanudación de sesión activa única, auto-expiración por `expires_at`, ejecución `run` y evaluación semántica `submit` contra `interview_saas`, conteo de `failed_attempts` y tiempos por reto, auto-cierre al aprobar los 3 retos, y ocultamiento de `reference_solution` mientras `status == 'in_progress'`.

**Acceptance criteria:**
- [ ] Al aprobar el 3er reto pendiente, la sesión pasa automáticamente a `completed` con `score = 100`.
- [ ] `submit` y `run` retornan error `409` si `expires_at <= now()`.
- [ ] `reference_solution` y `explanation` siempre son `None` mientras `status == 'in_progress'`.

**Verification:**
- [ ] Tests pass: Pruebas unitarias de servicio en `test_interviews.py`.

**Dependencies:** Task 2, Task 3, Task 4

**Files likely touched:**
- `apps/api/app/modules/interviews/service.py`

**Estimated scope:** Small (1 file)

---

### Task 6: Router REST `/api/v1/interviews/*` y suite `test_interviews.py`
**Description:** Crear `apps/api/app/modules/interviews/router.py` protegido con `get_current_user`, montarlo en `apps/api/app/main.py`, y escribir `apps/api/tests/test_interviews.py` probando los 9 retos en el sandbox Docker, el reloj/auto-cierre y la no-fuga de soluciones.

**Acceptance criteria:**
- [ ] Todos los endpoints `/api/v1/interviews/*` exigen JWT válido (`401` sin token).
- [ ] Las 9 `solution_query` devuelven entre 1 y 50 filas deterministas en `interview_saas`.
- [ ] `test_interviews.py` valida auto-cierre al 3er reto aprobado, bloqueo `409` al expirar y ocultamiento de soluciones en `in_progress`.

**Verification:**
- [ ] Tests pass: `pytest apps/api/tests/test_interviews.py -v` y `pytest apps/api/tests/ -v`

**Dependencies:** Task 5

**Files likely touched:**
- `apps/api/app/modules/interviews/router.py`
- `apps/api/app/main.py`
- `apps/api/tests/test_interviews.py`

**Estimated scope:** Medium (3 files)

---

### Checkpoint: After Tasks 4–6
- [ ] `pytest apps/api/tests/ -v` pasa al 100% sin regresiones.
- [ ] Los 9 casos de entrevista están verificados contra PostgreSQL 16 Sandbox.

---

## Phase 3: Frontend — Lobby, Workspace Cronometrado y Post-Mortem

### Task 7: Parametrización de `sqlCompleter.ts`, ruta `/interviews` y `interviewApi.ts`
**Description:** Parametrizar `sqlCompleter.ts` y `MonacoEditorPanel` con `schemaTables` opcional, agregar `'interviews'` a `AppPath` (`types/index.ts`, `routing.ts`, `useAppRouter.ts`, `SidebarNav.tsx`) y crear el cliente `apps/web/src/lib/interviewApi.ts`.

**Acceptance criteria:**
- [ ] `MonacoEditorPanel` autocompleta las 6 tablas de `interview_saas` cuando recibe `schemaTables`, sin afectar el comportamiento actual en ejercicios/playground.
- [ ] `/interviews` aparece en `SidebarNav` y actualiza `document.title`.
- [ ] `interviewApi.ts` tipa y consume los 7 endpoints `/api/v1/interviews/*`.

**Verification:**
- [ ] Build succeeds: `npm --prefix apps/web run build`

**Dependencies:** Task 6

**Files likely touched:**
- `apps/web/src/components/organisms/MonacoEditorPanel/sqlCompleter.ts`
- `apps/web/src/components/organisms/MonacoEditorPanel/MonacoEditorPanel.tsx`
- `apps/web/src/types/index.ts`
- `apps/web/src/lib/routing.ts`
- `apps/web/src/hooks/useAppRouter.ts`
- `apps/web/src/components/organisms/SidebarNav/SidebarNav.tsx`
- `apps/web/src/lib/interviewApi.ts`

**Estimated scope:** Medium (7 files — cambios pequeños de cableado)

---

### Task 8: Hook `useInterviewSession` y moléculas de entrevista
**Description:** Crear `apps/web/src/hooks/useInterviewSession.ts` (ticker sincronizado con `expires_at`, recuperación tras recarga, bloqueo de `⌘K` durante sesión activa) y las 4 moléculas Atomic Design (`InterviewTemplateCard`, `InterviewTimerBadge`, `InterviewChallengeStepper`, `InterviewHistoryTable`).

**Acceptance criteria:**
- [ ] El reloj muestra el tiempo restante real calculado contra `expires_at` del servidor y dispara recarga/expiración al llegar a `00:00`.
- [ ] Las 4 moléculas cumplen *Terminal Glow Minimal* y temas claro/oscuro sin estilos embebidos fuera del sistema de diseño.

**Verification:**
- [ ] Build succeeds: `npm --prefix apps/web run build`

**Dependencies:** Task 7

**Files likely touched:**
- `apps/web/src/hooks/useInterviewSession.ts`
- `apps/web/src/components/molecules/InterviewTemplateCard/InterviewTemplateCard.tsx`
- `apps/web/src/components/molecules/InterviewTimerBadge/InterviewTimerBadge.tsx`
- `apps/web/src/components/molecules/InterviewChallengeStepper/InterviewChallengeStepper.tsx`
- `apps/web/src/components/molecules/InterviewHistoryTable/InterviewHistoryTable.tsx`

**Estimated scope:** Medium (5 files)

---

### Task 9: Organismos `InterviewsLobbyView`, `InterviewSessionWorkspace`, `InterviewPostMortemView` e integración en `App.tsx`
**Description:** Implementar los 3 organismos principales de `/interviews` y conectarlos en `apps/web/src/App.tsx`: lobby con templates e historial (con invitación a iniciar sesión para invitados), workspace cronometrado sin pistas/`Ver solución`/`⌘K` con esquema `interview_saas` visible, y vista post-mortem con calificación simple, feedback de tiempo/intentos fallidos y soluciones de referencia.

**Acceptance criteria:**
- [ ] Durante `in_progress` no se renderizan pistas, botón de solución ni acceso a `⌘K`.
- [ ] Al aprobar el 3er reto o agotarse el tiempo, transiciona automáticamente a `InterviewPostMortemView`.
- [ ] `InterviewPostMortemView` muestra calificación (`0/33/67/100`), tiempo total y por reto, intentos fallidos y soluciones de referencia.

**Verification:**
- [ ] Build succeeds: `npm --prefix apps/web run build`

**Dependencies:** Task 8

**Files likely touched:**
- `apps/web/src/components/organisms/InterviewsLobbyView/InterviewsLobbyView.tsx`
- `apps/web/src/components/organisms/InterviewSessionWorkspace/InterviewSessionWorkspace.tsx`
- `apps/web/src/components/organisms/InterviewPostMortemView/InterviewPostMortemView.tsx`
- `apps/web/src/App.tsx`

**Estimated scope:** Medium (4 files)

---

### Checkpoint: After Tasks 7–9
- [ ] `npm --prefix apps/web run build` pasa con 0 errores TypeScript.
- [ ] Flujo completo de `/interviews` operativo en UI.

---

## Phase 4: Pruebas Frontend, Documentación y Cierre

### Task 10: Pruebas Vitest, verificación integral, Bitácora y Graphify
**Description:** Crear `apps/web/src/tests/interviews.test.tsx` cubriendo lobby, timer, ocultamiento de ayudas en sesión activa y reporte post-mortem; ejecutar la suite completa de backend y frontend; actualizar `docs/BITACORA.md` y ejecutar `python -m graphify update .`.

**Acceptance criteria:**
- [ ] `interviews.test.tsx` pasa en Vitest junto con toda la suite existente.
- [ ] `pytest apps/api/tests/ -v`, `npm --prefix apps/web test -- --run` y `npm --prefix apps/web run build` pasan sin errores.
- [ ] `docs/BITACORA.md` y `graphify-out/` actualizados.

**Verification:**
- [ ] Tests pass: `pytest apps/api/tests/ -v`
- [ ] Tests pass: `npm --prefix apps/web test -- --run`
- [ ] Build succeeds: `npm --prefix apps/web run build`

**Dependencies:** Task 9

**Files likely touched:**
- `apps/web/src/tests/interviews.test.tsx`
- `docs/BITACORA.md`

**Estimated scope:** Small (2 files + verification)

---

### Checkpoint: Complete
- [ ] Todos los criterios de éxito de `docs/SPEC-entrevistas-tecnicas.md` cumplidos.
- [ ] Listo para revisión y fusión a `main`.
