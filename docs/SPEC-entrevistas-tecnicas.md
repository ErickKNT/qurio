# Spec: Módulo de Entrevistas Técnicas SQL (v1) en Qurio

**Fecha:** 2026-11-27  
**Estado:** Aprobada (Fase 1 completada — lista para Planificación)  
**Intención vinculada:** [`docs/intent/entrevistas-tecnicas.md`](intent/entrevistas-tecnicas.md)  
**Metodología:** [`spec-driven-development`](../.agents/skills/spec-driven-development/SKILL.md)  

---

## 0. Supuestos Explícitos (`Surface Assumptions`)

```text
ASSUMPTIONS I'M MAKING:
1. El esquema `interview_saas` (6 tablas SaaS B2B) vivirá dentro del mismo contenedor PostgreSQL 16 (`ecommerce_sandbox`) en Docker, con permisos estrictos de solo lectura (`GRANT USAGE`, `GRANT SELECT`, `REVOKE CREATE`) para el rol `readonly_student`.
2. `SandboxRunner.execute_query` recibirá un parámetro `target_schema: str = "public"` validado contra un allowlist estricto (`{"public", "interview_saas"}`), ejecutando `SET LOCAL search_path TO interview_saas;` cuando sea entrevista (sin `public` en el path para evitar lectura accidental de las tablas de e-commerce).
3. Todas las mutaciones de sesiones y envíos (`interview_sessions`, `interview_submissions`) pasarán por FastAPI (`service_role`) para evitar manipulación del reloj o puntajes desde el cliente; las políticas RLS en Supabase concederán únicamente `SELECT` propio (`auth.uid() = user_id`).
4. Un usuario autenticado puede tener a lo sumo 1 sesión `in_progress` simultánea. Si recarga la página o regresa al lobby, reanuda esa sesión; si el tiempo ya expiró en servidor, el backend la marca automáticamente como `expired`.
5. Durante una entrevista activa (`status == 'in_progress'`) se ocultan pistas, el botón "Ver solución", el acceso al glosario y se deshabilita `⌘K` (Command Palette).
6. `MonacoEditorPanel` y `sqlCompleter.ts` se parametrizarán con `schemaTables` opcional para autocompletar las 6 tablas de `interview_saas` en lugar del `ECOMMERCE_TABLES_SCHEMA` estático.
```

---

## 1. Objective (Objetivo, Esquema y Catálogo de Casos)

Construir la **v1 del Módulo de Entrevistas Técnicas** (`/interviews`) como un simulador cronometrado 100% determinista de *live-coding* SQL sobre un esquema desconocido (`interview_saas`), con **3 simulacros por seniority** (*Junior*, *Mid*, *Senior*) y **3 retos exclusivos por sesión (9 casos nuevos)**, navegación libre entre retos, veredicto semántico inmediato por reto y reporte post-mortem al finalizar.

### 1.1 Esquema `interview_saas` (6 Tablas SaaS B2B)

1. **`cuentas`**: `cuenta_id` (PK), `nombre_empresa`, `industria`, `pais`, `fecha_alta`, `segmento` (`'startup' | 'pyme' | 'enterprise'`), `account_manager` (nullable).
2. **`planes`**: `plan_id` (PK), `nombre_plan`, `precio_mensual`, `limite_asientos`, `nivel_tier`.
3. **`suscripciones`**: `suscripcion_id` (PK), `cuenta_id` (FK), `plan_id` (FK), `fecha_inicio`, `fecha_fin` (nullable), `estado` (`'activa' | 'cancelada' | 'prueba' | 'pausada'`), `asientos_contratados`.
4. **`facturas_saas`**: `factura_id` (PK), `suscripcion_id` (FK), `periodo_mes`, `monto`, `estado_cobro` (`'pagada' | 'fallida' | 'pendiente' | 'reembolsada'`), `fecha_pago` (nullable).
5. **`eventos_uso`**: `evento_id` (PK), `cuenta_id` (FK), `usuario_email`, `tipo_evento`, `fecha_evento`.
6. **`tickets_soporte`**: `ticket_id` (PK), `cuenta_id` (FK), `prioridad` (`'baja' | 'media' | 'alta' | 'critica'`), `estado` (`'abierto' | 'en_progreso' | 'resuelto'`), `creado_en`, `resuelto_en` (nullable).

### 1.2 Catálogo de los 3 Simulacros y 9 Retos Exclusivos

| Simulacro (`template_id`) | Seniority | Duración | Reto (`challenge_id`) | Título del Reto | Concepto SQL Evaluado |
| :--- | :---: | :---: | :--- | :--- | :--- |
| **`junior-sql`** | Junior | 30 min | `int-jr-01` | Cuentas Enterprise activas sin Account Manager | `JOIN` + `WHERE ... IS NULL` (3VL) |
| **`junior-sql`** | Junior | 30 min | `int-jr-02` | Ingresos cobrados por industria y segmento | `JOIN` 3 tablas + `GROUP BY` + `HAVING` |
| **`junior-sql`** | Junior | 30 min | `int-jr-03` | Cuentas activas sin tickets críticos | `LEFT JOIN` anti-join con filtro en `ON` |
| **`mid-analytics`** | Mid | 40 min | `int-mid-01` | Cuentas con sobreuso de asientos vs. límite del plan | Aritmética + `CASE WHEN` |
| **`mid-analytics`** | Mid | 40 min | `int-mid-02` | Tasa de éxito de cobro y monto fallido por mes | Agregación condicional + `NULLIF` / `ROUND` |
| **`mid-analytics`** | Mid | 40 min | `int-mid-03` | Top 2 cuentas por facturación pagada en cada segmento | CTE + `DENSE_RANK() OVER (PARTITION BY ...)` |
| **`senior-engineering`** | Senior | 45 min | `int-sr-01` | Evolución de MRR mensual y variación MoM (%) | CTE + `LAG()` |
| **`senior-engineering`** | Senior | 45 min | `int-sr-02` | Retención mes a mes de usuarios activos por cohorte | `DATE_TRUNC` + `COUNT(DISTINCT)` |
| **`senior-engineering`** | Senior | 45 min | `int-sr-03` | Detección de cuentas en riesgo de churn | Múltiples CTEs sin fan-out cartesiano |

---

## 2. Tech Stack & Architecture Contracts

* **Backend:** FastAPI (`Python 3.12`), `pydantic >= 2.0`, `sqlglot >= 25.0.0` (dialecto `postgres`), `asyncpg >= 0.30.0`.
* **Sandbox Database:** PostgreSQL 16 (`postgres:16-alpine` en Docker, puerto `5433`, `statement_timeout = 2000ms`).
* **Aplicación / Persistencia:** Supabase Cloud (Auth JWT + PostgreSQL con RLS + cliente `service_role` desde FastAPI).
* **Frontend:** React 18, TypeScript 5.7 (`strict: true`), Tailwind CSS 3.4 (*Terminal Glow Minimal*), Monaco Editor (`@monaco-editor/react`).

### 2.1 Modelo de Datos en Supabase (`database/supabase/08_technical_interviews.sql`)

* **`public.interview_sessions`**: `id` (UUID PK), `user_id` (UUID FK `auth.users`), `template_id` (`TEXT`), `status` (`CHECK IN ('in_progress', 'completed', 'expired')`), `started_at`, `expires_at`, `finished_at` (nullable), `duration_seconds` (`INT`), `elapsed_seconds` (`INT`), `score` (`INT CHECK (score BETWEEN 0 AND 100)`), `passed_count` (`INT`), `total_challenges` (`INT`).
* **`public.interview_submissions`**: `id` (UUID PK), `session_id` (UUID FK `interview_sessions` `ON DELETE CASCADE`), `user_id` (UUID), `challenge_id` (`TEXT`), `last_sql` (`TEXT`), `passed` (`BOOLEAN`), `attempts_count` (`INT`), `failed_attempts` (`INT NOT NULL DEFAULT 0`), `first_attempt_at` (nullable `TIMESTAMPTZ`), `first_passed_at` (nullable), `last_execution_ms` (`NUMERIC`), `updated_at` (`TIMESTAMPTZ`), `UNIQUE (session_id, challenge_id)`.
* **RLS:** `SELECT` habilitado únicamente para `auth.uid() = user_id`; todas las escrituras se ejecutan exclusivamente vía `service_role` desde FastAPI.

### 2.2 Contratos REST FastAPI (`/api/v1/interviews/*`, JWT obligatorio `get_current_user`)

| Método y Ruta | Responsabilidad | Reglas clave |
| :--- | :--- | :--- |
| `GET /api/v1/interviews/templates` | Lista los 3 simulacros y su metadata | Sin `solution_query` ni explicaciones. |
| `GET /api/v1/interviews/sessions` | Historial de sesiones del usuario | Auto-expira sesiones `in_progress` cuyo `expires_at <= now()`. |
| `POST /api/v1/interviews/sessions` | Inicia una sesión para `template_id` | Si ya existe una `in_progress` vigente, la devuelve en lugar de duplicar. |
| `GET /api/v1/interviews/sessions/{session_id}` | Detalle completo de sesión | Oculta `reference_solution` y explicación mientras `status == 'in_progress'`; los revela en `completed`/`expired`. |
| `POST /api/v1/interviews/sessions/{session_id}/run` | Ejecución libre (`Probar`) contra `interview_saas` | Solo lectura `SELECT`; no evalúa ni muta `interview_submissions`; retorna `409` si expiró. |
| `POST /api/v1/interviews/sessions/{session_id}/submit` | Evalúa semánticamente un reto | Persiste intento, `failed_attempts` y veredicto (`PASSED`/`FAILED`); si `passed_count == total_challenges`, ejecuta **auto-cierre** (`status = 'completed'`, `score = 100`, `finished_at = now()`) y retorna `session_completed: true` + reporte post-mortem; retorna `409` si expiró. |
| `POST /api/v1/interviews/sessions/{session_id}/finish` | Cierra la sesión y calcula `score` | Calcula calificación simple (`round(passed_count / total_challenges * 100)`) en servidor y retorna reporte post-mortem con feedback determinista de tiempo invertido e intentos fallidos por reto. |

### 2.3 Arquitectura Frontend (Atomic Design Pragmático)

* **Enrutamiento:** Nueva ruta `/interviews` en `AppPath` (`routing.ts`, `useAppRouter.ts`), entrada en [`SidebarNav.tsx`](../apps/web/src/components/organisms/SidebarNav/SidebarNav.tsx) y títulos dinámicos en `useDocumentTitle`.
* **Moléculas (`src/components/molecules/`):** `InterviewTemplateCard`, `InterviewTimerBadge`, `InterviewChallengeStepper`, `InterviewHistoryTable`.
* **Organismos (`src/components/organisms/`):** `InterviewsLobbyView`, `InterviewSessionWorkspace`, `InterviewPostMortemView`.
* **Hook (`src/hooks/useInterviewSession.ts`):** Sincroniza el ticker local contra `expires_at` del servidor, recupera sesiones activas tras recargar y deshabilita `⌘K` durante `in_progress`.

---

## 3. Commands (Comandos Ejecutables de Verificación)

```powershell
# 1. Pruebas automatizadas de Backend (Entrevistas, Seguridad AST y Consistencia)
pytest apps/api/tests/test_interviews.py apps/api/tests/test_security.py apps/api/tests/test_schema_consistency.py -v

# 2. Suite completa de Backend
pytest apps/api/tests/ -v

# 3. Pruebas automatizadas de Frontend (Vitest)
npm --prefix apps/web test -- --run

# 4. Compilación TypeScript y Build de Producción Frontend
npm --prefix apps/web run build

# 5. Actualización obligatoria del Grafo de Conocimiento (Graphify)
python -m graphify update .
```

---

## 4. Project Structure (Archivos a Crear / Modificar)

```text
docs/
├── intent/entrevistas-tecnicas.md            → Declaración de intención confirmada
├── SPEC-entrevistas-tecnicas.md              → Esta especificación técnica formal
└── BITACORA.md                               → Registro de avance por fase

database/
├── sandbox/interview_saas_seed.sql           → Esquema `interview_saas` (6 tablas + datos deterministas)
└── supabase/08_technical_interviews.sql      → Tablas `interview_sessions`, `interview_submissions` y RLS

docker-compose.yml                            → Montaje de `interview_saas_seed.sql` en `docker-entrypoint-initdb.d`

apps/api/app/
├── main.py                                   → Registro de `interviews_router` bajo `/api/v1`
├── modules/runner/service.py                 → Soporte `target_schema` con allowlist `{"public", "interview_saas"}`
└── modules/interviews/
    ├── __init__.py
    ├── catalog.py                            → 3 templates + 9 retos con `solution_query` y explicación
    ├── schemas.py                            → Modelos Pydantic de templates, sesiones, envíos y post-mortem
    ├── service.py                            → Reloj en servidor, auto-expiración, evaluación y cálculo de score
    └── router.py                             → Endpoints `/api/v1/interviews/*`

apps/api/tests/
└── test_interviews.py                        → Pruebas de aislamiento, los 9 retos en sandbox, reloj y no-fuga de soluciones

apps/web/src/
├── types/index.ts                            → `AppPath` (`'interviews'`) y tipos de entrevistas
├── lib/
│   ├── routing.ts                            → Mapeo `/interviews`
│   └── interviewApi.ts                       → Cliente REST `/api/v1/interviews/*`
├── hooks/
│   ├── useAppRouter.ts                       → Título y cabecera para `/interviews`
│   └── useInterviewSession.ts                → Estado de sesión activa, ticker y bloqueo de `⌘K`
├── components/
│   ├── molecules/
│   │   ├── InterviewTemplateCard/
│   │   ├── InterviewTimerBadge/
│   │   ├── InterviewChallengeStepper/
│   │   └── InterviewHistoryTable/
│   └── organisms/
│       ├── SidebarNav/SidebarNav.tsx         → Enlace a Entrevistas Técnicas
│       ├── MonacoEditorPanel/sqlCompleter.ts → Parametrización opcional de `schemaTables`
│       ├── InterviewsLobbyView/
│       ├── InterviewSessionWorkspace/
│       └── InterviewPostMortemView/
└── tests/interviews.test.tsx                 → Pruebas Vitest de lobby, timer, workspace y post-mortem
```

---

## 5. Code Style & Security Contract

Contrato de aislamiento de esquema en [`apps/api/app/modules/runner/service.py`](../apps/api/app/modules/runner/service.py):

```python
ALLOWED_SANDBOX_SCHEMAS = frozenset({"public", "interview_saas"})


def resolve_search_path(target_schema: str) -> str:
    if target_schema not in ALLOWED_SANDBOX_SCHEMAS:
        raise ValueError(f"Esquema no autorizado en sandbox: {target_schema}")
    return f"SET LOCAL search_path TO {target_schema};"
```

Regla de confidencialidad en [`apps/api/app/modules/interviews/service.py`](apps/api/app/modules/interviews/service.py):
* Mientras `session.status == "in_progress"`, `reference_solution` y `explanation` se serializan como `None` en toda respuesta hacia el cliente.

---

## 6. Testing Strategy

* **Backend (`pytest`):**
  * **Seguridad y aislamiento:** Verificar que `target_schema="interview_saas"` impide leer tablas de `public.*` (ej. `SELECT * FROM clientes` falla con `UndefinedTableError`) y que `validate_sql_security` bloquea cualquier DML/DDL.
  * **Consistencia de los 9 retos:** Ejecutar las 9 `solution_query` contra `interview_saas` en el sandbox Docker, verificando que todas devuelvan entre `1` y `50` filas deterministas y que las trampas pedagógicas (ej. olvidar `IS NULL` o `ON` en `LEFT JOIN`) devuelvan conjuntos distintos.
  * **Reloj y confidencialidad:** Verificar que `GET /sessions/{id}` oculta soluciones en `in_progress`, que `submit` devuelve `409` tras `expires_at`, y que `finish` calcula el puntaje en servidor.
* **Frontend (`Vitest`):**
  * Renderizado del lobby con los 3 simulacros e historial, cuenta regresiva de `InterviewTimerBadge`, ocultamiento de pistas/solución durante sesión activa y despliegue de soluciones en `InterviewPostMortemView`.

---

## 7. Boundaries

* **Always:** Ejecutar `pytest` y `npm --prefix apps/web test -- --run` + `build` tras cambios; respetar Atomic Design Pragmático (`AGENTS.md`); mantener `interview_saas` estrictamente `READ_ONLY`.
* **Ask first:** Ejecutar `08_technical_interviews.sql` en Supabase Cloud; modificar políticas RLS existentes; cambiar la fórmula de puntuación o duración de sesiones tras aprobar esta `SPEC`.
* **Never:** Exponer `solution_query` en respuestas de `/templates` o sesiones `in_progress`; otorgar XP repetible por simulacros; introducir llamadas a LLMs en la v1; modificar datos de `public.*` en el sandbox.

---

## 8. Success Criteria

1. Un usuario autenticado inicia cualquiera de los 3 simulacros (`junior-sql`, `mid-analytics`, `senior-engineering`), ve el esquema `interview_saas` de 6 tablas y navega libremente entre sus 3 retos sin acceso a pistas, solución ni `⌘K`.
2. Las consultas `Probar` y `Enviar` corren en el PostgreSQL 16 Sandbox bajo `search_path = interview_saas` (`statement_timeout = 2000ms`), devolviendo veredicto semántico inmediato al enviar.
3. Si el usuario recarga la página, recupera la sesión `in_progress` con el tiempo restante real calculado desde `expires_at` del servidor; si el tiempo se agota, el backend bloquea nuevos envíos (`409`) y habilita el reporte post-mortem.
4. Al finalizar (`finish` o expiración), se muestra el reporte post-mortem con puntaje, intentos y soluciones de referencia, y la sesión queda registrada en el historial de Supabase.

---

## 9. Decisiones Cerradas (Aprobadas por el Usuario)

1. **Calificación simple + feedback accionable:** Calificación proporcional simple sobre los 3 retos (`0 / 33 / 67 / 100`), acompañada de feedback determinista sobre el tiempo invertido (total y por reto) y los intentos fallidos para que el candidato sepa en qué trabajar.
2. **Duraciones confirmadas:** **30 min** (*Junior*), **40 min** (*Mid*) y **45 min** (*Senior*).
3. **Cierre automático al aprobar los 3 retos:** Al aprobar el tercer reto pendiente, la sesión se cierra automáticamente (`status = 'completed'`, `score = 100`) y muestra el reporte post-mortem.
