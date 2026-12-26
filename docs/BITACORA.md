# Bitácora de Desarrollo — Qurio

Este documento registra cronológicamente las fases, decisiones arquitectónicas, artefactos entregados y el estado operativo del proyecto **Qurio**. **Debe actualizarse obligatoriamente al concluir cada hito o cambio de fase.**

---

## 1. Estado Actual del Proyecto

* **Fase Actual:** **Remediación P0 de Seguridad y Estabilidad (`fix/p0-security-hardening`) fusionada en `main`**  
* **Próxima Fase:** **Remediación P1 (Anti-cheat en servidor, privacidad pública, observabilidad, índices DB y concurrencia Frontend)**  
* **Rama Git Activa:** `main` (con `fix/p0-security-hardening` fusionada y sincronizada)  
* **Estado Operativo Real de Infraestructura (Verificación Forense y Ejecutable):**
  * Contenedor Docker Sandbox (`qurio-postgres-sandbox` en `localhost:5433`): Activo y saludable (`healthy`) con esquemas `public` (10 tablas) e `interview_saas` (6 tablas).
  * API FastAPI (`apps/api`): **100% Verificado en vivo** — suite completa de **13 archivos / 155 pruebas Pytest aprobadas (`0` fallidas, `0` errores, `0` omitidas)** contra PostgreSQL 16 real.
  * Frontend React 18 + Vite (`apps/web`): **100% Verificado** — `typecheck` (`tsc --noEmit`) limpio, suite de **118 pruebas en Vitest** (`16` archivos, `118/118 passed`), y build de producción `dist/` limpio (**2,330 módulos, 0 errores TypeScript**).
  * E2E en Navegador Real (`apps/web/e2e/pilot_e2e_suite.mjs`): **19 de 19 comprobaciones pasadas (0 fallidas)** en Google Chrome headless (última corrida registrada en Entrada 70).
  * **Despliegue en Vivo (Producción / Piloto):**
    * Frontend (`apps/web`): `https://qurio-kohl.vercel.app` (Vercel).
    * API (`apps/api`): `https://qurio-api-production.up.railway.app` (Railway `US East`, conectado a Supabase y Sandbox; variable `PUBLIC_APP_URL=https://qurio-kohl.vercel.app` configurada).
    * Sandbox SQL (`database/sandbox`): servicio privado en Railway `US East` (`*.railway.internal:5432`, sin exposición pública).
  * Supabase Cloud: Migraciones `07_avatar_storage.sql`, `08_technical_interviews.sql`, `09_operational_security_persistence.sql`, `10_interview_v2_rotation.sql`, `12_exercise_types.sql` y `13_p0_security_hardening.sql` aplicadas y confirmadas.

---

## 2. Tablero de Control de Fases

| Fase | Nombre | Estado | Rama Git | Hito Entregado |
| :---: | :--- | :---: | :---: | :--- |
| **0** | **Definición y Especificación** | ✅ Concluida | `main` | Declaración de intención, PRD, SAD, Sistema de Diseño y Reglas. |
| **1** | **Cimientos de Datos & Docker** | ✅ Concluida | `feat/database-and-docker-infra` | Sandbox PostgreSQL aislado, dataset de 10 tablas, esquemas Supabase y docker-compose. |
| **2** | **Motor de Ejecución y Evaluación** | ✅ Concluida | `feat/fastapi-runner-evaluator` | API FastAPI, pool seguro con asyncpg, evaluador semántico y pruebas iniciales. |
| **3** | **Frontend Base & Atomic Design** | ✅ Concluida | `feat/web-atomic-design` | React + Vite + Tailwind, árbol de componentes (átomos/moléculas/organismos/plantillas), auth y build validado. |
| **4** | **Flujo Principal End-to-End** | ✅ Concluida | `feat/exercise-ide-flow` | Monaco Editor, DataGrid tabular con tipos de datos, especificación del ejercicio con pistas, cliente API FastAPI y modal de recompensa XP. |
| **5** | **Catálogo, Playground & Gamificación** | ✅ Concluida | `feat/curriculum-and-gamification` | Rutas con syllabus interactivo, SQL Playground libre con explorador de esquemas, Logros con filtros y Mi Perfil con mapa de calor. |
| **6** | **Autenticidad, Calidad & Despliegue** | ✅ Concluida | `feat/authenticity-and-polish` | 404 temática SQL, favicon SVG propio, metadatos OG, adaptabilidad móvil y transparencia de contacto. |
| **+** | **Temas (Claro/Oscuro) & README** | ✅ Concluida | `feat/theme-support-and-readme` | Tokens Tailwind CSS dinámicos, toggle sol/luna, temas Monaco reactivos y README.md exhaustivo. |
| **7** | **Expansión Curricular (3 Rutas)** | ✅ Concluida | `feat/curriculum-expansion-3-tracks` | 18 ejercicios completos, didáctica SQLBolt, checklist de sub-objetivos interactiva. |
| **9** | **Hardening de Seguridad & AST** | ✅ Concluida | `main` (vía `security/phase-9-hardening`) | SQLGlot AST, defensa en profundidad, ES256 JWKS, Rate Limiting, RPC certified progress en Supabase Cloud. |
| **8/9+** | **Expansión Curricular Piramidal (50 Retos)** | ✅ Concluida | `main` (vía `feat/curriculum-expansion-50-exercises`) | Pirámide completa de 50 retos fundamentados en ISO/IEC 9075:2016 y PostgreSQL 16, 12 módulos, 10 tablas de muestra, 100% verificado en sandbox. |
| **10 (Doc)** | **Blueprint v1.2 & Plan de Estabilización v1.2** | ✅ Concluida | `docs/product-business-blueprint-v1` | `QURIO_PRODUCT_BUSINESS_BLUEPRINT.md` v1.2 y `PHASE_10_STABILIZATION_PLAN.md` v1.2 sincronizados. |
| **10 (Base)** | **Auditoría Operativa y Línea Base de Desarrollo** | ✅ Concluida | `docs/operational-baseline-v1` | `QURIO_OPERATIONAL_AUDIT.md` (diagnóstico forense) y `QURIO_OPERATIONAL_BASELINE.md` (prioridades de grupo piloto). |
| **10 (Ejec)** | **Estabilización Técnica Integral (Bloques A, B, C, D)** | ✅ Concluida | `feat/phase-10-stabilization` | Resolución de brechas `C-01` a `C-05`, suites de pruebas 100% exitosas (69 backend / 8 frontend), build limpio y sandbox apagado. |
| **11** | **Preparación del Piloto, Hardening v6.3 y E2E** | ✅ Concluida | `main` (vía `feat/phase-11-pilot-readiness`) | Endurecimiento CLS/RLS, RPC autoritativa de XP/rachas, rollback v4.0 y suite E2E Playwright. |
| **12** | **Consola de Administración, Live Ops y Observabilidad** | ✅ Implementada (Aislada) | `feat/phase-12-admin-console` | RBAC criptográfico `app_metadata.role`, API `/admin/*` (Live Ops, `pg_stat_activity`, Replay Forense, Auditoría AST, Killswitches), UI Atomic Design lazy en `vendor-admin` y code splitting base (`114.72 kB`). |
| **15** | **Evolución UX, Consola SQL, Diagrama ER & Guías Modulares** | ✅ Concluida | `main` (vía `feat/ux-pedagogy-and-er-upgrade`) | Drawer móvil + tabs en Playground, modo dual Probar/Enviar, Playground multi-tab + Historial, Diagrama ER interactivo (`10` tablas), `12` guías teóricas con micro-diagramas, Referencia SQL + `⌘K`, OAuth GitHub y Constancias. |
| **16** | **Constancias Verificables PDF/QR, LinkedIn & Modo QA Admin** | ✅ Concluida | `main` (vía `feat/verifiable-certificates-pdf-linkedin`) | Emisión idempotente (`user_certificates`), PDF vectorial A4 oscuro con QR (`reportlab`), enlace público `/verify/:code`, QR SVG, *Añadir a LinkedIn*, UI *Terminal Glow Minimal* y desbloqueo QA Admin (`app_metadata.role === 'admin'`). |
| **17** | **Rediseño Bento del Perfil de Usuario & Métricas Reales** | ✅ Concluida | `main` (vía `feat/profile-bento-redesign`) | Banner heroico, edición CLS (`display_name`, `bio`, `avatar_url`), heatmap anual 52 semanas (`user_daily_activity` 365d), rutas activas, vitrina de insignias, precisión SQL real y certificaciones. |
| **18** | **Ruta 4: Ingeniería y Manipulación de Datos (DML & DDL)** | ✅ Concluida | `feat/track-4-dml-ddl-engineering` | Motor transaccional efímero en `pg_temp` con `ROLLBACK` determinista, seguridad AST contextual (`read_only`, `dml`, `ddl`), 16 nuevos retos (`sort_order` 61..76 en Módulos 13 a 16), 4 guías interactivas, snippets DML/DDL en Monaco y constancia PDF/QR. |
| **19** | **Actualización de Imagen de Perfil (Supabase Storage)** | ✅ Concluida | `feat/profile-avatar-upload` | Script `07_avatar_storage.sql` (bucket `avatars` sin SVG + RLS `auth.uid()`), procesamiento 256×256 WebP en `<canvas>`, Átomo `UserAvatar`, Molécula `AvatarUploader`, eliminación del campo URL externa y restauración al avatar del proveedor OAuth. |
| **20** | **Auditoría Curricular y Expansión a 80 Retos** | ✅ Concluida | `feat/curriculum-audit-80-exercises` | Corrección de bloques `concept`, calibración de `ecommerce_seed.sql`, expansión a 80 retos / 240 pistas y glosario SQL completo. |
| **21** | **Entrevistas Técnicas SQL (v1)** | ✅ Concluida | `feat/technical-interviews-v1` | Esquema `interview_saas` (6 tablas), 3 simulacros (*Junior*/*Mid*/*Senior*), 9 retos, reloj en servidor y reporte post-mortem. |
| **22** | **Pulido de Movimiento UI & Skeleton Loaders** | ✅ Concluida | `feat/ui-motion-polish` / `feat/skeleton-loaders` | Tokens de easing, `@starting-style`, *hold-to-confirm* (`1500ms`), átomo `Skeleton` y loaders estructurales en vistas/modales. |
| **23** | **Saneamiento Técnico, E2E y Sincronización** | ✅ Concluida | `fix/tech-debt-e2e-and-sync` | Actualización de `pilot_e2e_suite.mjs` (**19/19**), validación en vivo de `interview_saas` en Docker, actualización de `BITACORA.md` y Graphify. |
| **24** | **Hardening de Seguridad y CI** | ✅ Concluida | `main` (vía `security/phase-24-hardening-and-ci`) | Anti-spoofing `X-Forwarded-For`, cleanup periódico de rate limit, `ALLOW_HS256_TOKENS=False`, CORS/HSTS/docs restringidos, AST hardening (`generate_series`, catálogos PG16, `strip_sql_comments`), persistencia SQL `09_operational_security_persistence.sql`, `typecheck` y CI en GitHub Actions. |
| **25** | **Resiliencia de UI y Experiencia en Workspace** | ✅ Concluida | `main` (vía `feat/phase-25-ui-resilience-and-workspace-ux`) | `ErrorBoundary` global tematizado, botón `Reintentar consulta` en errores SQL, diagnóstico pedagógico determinista (`diagnostic_code`/`diagnostic_hint`), tablas comparativas lado a lado en `DataGridResults` y exportación CSV (RFC 4180) / JSON en Playground. |
| **26** | **Onboarding, Autogestión de Cuenta y Accesibilidad** | ✅ Concluida | `main` (vía `feat/phase-26-onboarding-account-a11y`) | Contraste WCAG AA dual (`--color-content-muted`), `useFocusTrap` en 6 modales (con `onCloseRef` estable), `OnboardingCard` saltable en inicio, `DELETE /api/v1/account/me`, `AccountSecurityCard` y limpieza de historial/pestañas del Playground al cerrar sesión. |
| **27** | **Entrevistas Técnicas SQL v2** | ✅ Concluida | `main` (vía `feat/phase-27-technical-interviews-v2`) | Banco ampliado a 18 retos (6 por nivel), rotación inteligente sin repetición inmediata (`10_interview_v2_rotation.sql`), rúbrica AST (`quality.py`) y post-mortem conectado al currículum (`Repasar: ...`). |

---

## 3. Registro Cronológico de Entradas

### [2026-11-07] — Entrada 01: Inicio, Inspección y Setup de Skills
* **Objetivo:** Explorar la propuesta inicial y dotar al entorno de las habilidades necesarias para desarrollo riguroso.
* **Actividades:**
  * Lectura e inspección del documento fundacional [`docs/SQL_Academy_Propuesta_Arquitectura_MVP.md`](SQL_Academy_Propuesta_Arquitectura_MVP.md).
  * Instalación de 33 skills en `.agents/skills/` provenientes de Dietrich Gebert (Ponytail), Addy Osmani (Agent Skills), Vercel Labs (Find Skills) y Graphify Labs.
  * Versionado del gestor de habilidades en `skills-lock.json`.

---

### [2026-11-07] — Entrada 02: Revisión del Sistema de Diseño Visual
* **Objetivo:** Analizar los mockups de interfaz generados en Google Stitch.
* **Actividades:**
  * Inspección de las 10 subcarpetas en `docs/stitch_qurio_interactive_sql_platform/`.
  * Adopción formal del sistema de diseño [`Terminal Glow Minimal`](stitch_qurio_interactive_sql_platform/stitch_qurio_interactive_sql_platform/terminal_glow_minimal/DESIGN.md): paleta `#0B1020`, tipografía `Inter` + `JetBrains Mono`, bordes luminescentes sutiles y ergonomía de estación de trabajo.

---

### [2026-11-07] — Entrada 03: Entrevista de Requerimientos y Declaración de Intención
* **Objetivo:** Extraer la intención real del producto antes de escribir código (vía `interview-me`).
* **Decisiones Acordadas:**
  * **Usuario:** Público autodidacta en la web (estudiantes, analistas y desarrolladores junior).
  * **Alcance del MVP:** Rutas guiadas + evaluación semántica + Playground analítico. Laboratorios DDL complejos con contenedores efímeros quedan explícitamente fuera del MVP para evitar sobrecoste y riesgo operativo.
  * **Acceso:** Registro obligatorio liviano desde el inicio para vincular progreso y seguridad al `user_id`.
  * **Arquitectura Híbrida:** Supabase para Auth y datos de aplicación + Docker aislado para el runner de PostgreSQL.
* **Entregable:** [`docs/intent/qurio-mvp.md`](intent/qurio-mvp.md).

---

### [2026-11-07] — Entrada 04: Especificación Técnica (PRD y SAD)
* **Objetivo:** Formalizar los contratos funcionales y arquitectónicos antes de implementar (vía `spec-driven-development`).
* **Decisiones Acordadas:**
  * Distribución de los 50 retos en pirámide: **22** en *SQL Foundations* (44%), **18** en *Relational SQL* (36%) y **10** en *Advanced Queries* (20%).
  * Diagramas de secuencia y flujo para el motor de evaluación semántica.
* **Entregables:**
  * [`docs/PRD.md`](PRD.md): Requerimientos funcionales, no funcionales e historias de usuario en Gherkin.
  * [`docs/SAD.md`](SAD.md): Arquitectura de software, modelo de datos ER, seguridad del runner y estructura monorepo.

---

### [2026-11-07] — Entrada 05: Directrices de Autenticidad y Atomic Design Pragmático
* **Objetivo:** Blindar el código para que no parezca una plantilla genérica generada por IA.
* **Decisiones Acordadas:**
  * **Anti-AI Slop:** Manejo riguroso de errores inline en formularios (sin `alert()`), favicon SVG propio, 404 temática SQL, títulos dinámicos y cero banners de cookies o páginas de gracias artificiales.
  * **Atomic Design Pragmático:** Obligatoriedad estricta de organizar la UI en `atoms/`, `molecules/`, `organisms/` y `templates/` (prohibido crear componentes visuales huérfanos). Rechazo de átomos envoltorios triviales innecesarios (anti-dogma).
* **Entregable:** [`AGENTS.md`](../AGENTS.md) actualizado con estas reglas como contrato del repositorio.

---

### [2026-11-07] — Entrada 06: Conexión Inicial con GitHub
* **Objetivo:** Configurar el control de versiones y el repositorio remoto.
* **Actividades:**
  * Creación de `.gitignore` integral para Node, Python, Docker y variables de entorno.
  * Configuración de usuario Git: `ErickKNT` / `erickipn14@gmail.com`.
  * Vinculación remota con [`https://github.com/ErickKNT/qurio.git`](https://github.com/ErickKNT/qurio.git).
  * Commit inicial y push de la rama `main`.

---

### [2026-11-07] — Entrada 07: Fase 1 — Cimientos de Datos & Docker Sandbox
* **Rama:** `feat/database-and-docker-infra` → Fusionada en `main`.
* **Entregables de Base de Datos:**
  * [`database/sandbox/init.sql`](../database/sandbox/init.sql): Rol `readonly_student`, `statement_timeout = 2000ms`, `work_mem = 16MB`, permisos exclusivos de lectura.
  * [`database/sandbox/ecommerce_seed.sql`](../database/sandbox/ecommerce_seed.sql): 10 tablas relacionales del dataset `Ecommerce_Production_DB` con 15 clientes, pedidos, facturas, productos, inventario y almacenes.
  * [`database/supabase/01_schema.sql`](../database/supabase/01_schema.sql): DDL completo con políticas RLS para Supabase.
  * [`database/supabase/02_seed_curriculum.sql`](../database/supabase/02_seed_curriculum.sql): Semillas de rutas, módulos, pistas y primeros retos.
  * [`docker-compose.yml`](../docker-compose.yml): Orquestación del servicio `postgres-sandbox` en el puerto `5433`.
* **Verificación Práctica:**
  * Contenedor levantado y saludable.
  * Pruebas de consulta exitosas con el rol restringido.
  * Prueba de bloqueo destructivo confirmada: `cannot execute DROP TABLE in a read-only transaction`.
  * Verificación visual confirmada por el usuario conectándose exitosamente con **DataGrip**.
  * Merge a `main` y push a GitHub.

---

### [2026-11-07] — Entrada 08: Fase 2 — Motor de Ejecución y Evaluación en FastAPI
* **Rama:** `feat/fastapi-runner-evaluator`
* **Entregables de Backend:**
  * [`apps/api/app/core/config.py`](../apps/api/app/core/config.py): Gestión de variables de entorno y configuración para el Sandbox y Supabase vía `pydantic-settings`.
  * [`apps/api/app/modules/runner/security.py`](../apps/api/app/modules/runner/security.py): Filtro AST/Regex de seguridad estricta para bloquear inyecciones, sentencias múltiples, DDL (`DROP`, `ALTER`, `TRUNCATE`), DML destructivo (`INSERT`, `UPDATE`, `DELETE`) y funciones peligrosas (`pg_sleep`). Limitador automático de filas a 1,000 registros.
  * [`apps/api/app/modules/runner/service.py`](../apps/api/app/modules/runner/service.py): Manejador de pool asíncrono con `asyncpg`, timeouts estrictos por sentencia (`statement_timeout = 2000ms`), transacciones `readonly=True` y serialización de tipos PostgreSQL (Decimal, DateTime, UUID).
  * [`apps/api/app/modules/runner/evaluator.py`](../apps/api/app/modules/runner/evaluator.py): Evaluador semántico completo que compara cardinalidad, nombres/cantidad de columnas, tolerancia a flotantes y nulos, multiconjuntos (frecuencias con `Counter` cuando el orden no importa) y secuencial estricto (cuando `check_order=True`). Cálculo dinámico de XP con penalizaciones progresivas por pistas.
  * [`apps/api/app/modules/curriculum/repository.py`](../apps/api/app/modules/curriculum/repository.py): Repositorio resiliente que consulta Supabase REST y cuenta con respaldo offline de datos semilla.
  * [`apps/api/app/modules/runner/router.py`](../apps/api/app/modules/runner/router.py): Endpoints REST para salud (`/health`), ejecución libre en playground (`/playground/execute`), listado/detalle de ejercicios (`/exercises`) y envío/evaluación semántica (`/exercises/{id}/submit`).
  * [`apps/api/app/main.py`](../apps/api/app/main.py): Aplicación principal FastAPI con ciclo de vida asíncrono (`lifespan`), middleware CORS y documentación interactiva Swagger/Redoc.
  * [`apps/api/Dockerfile`](../apps/api/Dockerfile) & [`docker-compose.yml`](../docker-compose.yml): Contenerización y orquestación unificada en Docker del sandbox y de la API.
* **Pruebas y Verificación:**
  * 26 pruebas automáticas implementadas con `pytest` y `pytest-asyncio`:
    * 10 pruebas de seguridad y límite de filas (`test_security.py`).
    * 8 pruebas unitarias del algoritmo de evaluación semántica (`test_evaluator.py`).
    * 8 pruebas de integración de endpoints en vivo contra el Sandbox PostgreSQL local (`test_integration.py`).
  * Resultado: **26/26 pruebas aprobadas en 0.17 segundos**.

---

### [2026-11-08] — Entrada 09: Fase 3 — Frontend Base & Atomic Design Pragmático
* **Rama:** `feat/web-atomic-design`
* **Entregables de Frontend:**
  * **Setup e Infraestructura Web:**
    * Inicialización de `apps/web` con Vite + React 18 + TypeScript estricto.
    * Configuración de Tailwind CSS 3.4 con los tokens de *Terminal Glow Minimal* (`#0B1020`, `#111827`, `#172033`, `#1E293B`, `#6366F1`, `#38BDF8`, `#22C55E`, `#F59E0B`).
    * Tipografía oficial dual: `Plus Jakarta Sans` / `Inter` para narrativa y UI, y `JetBrains Mono` para código, metadatos, latencias y atajos de teclado.
    * Isotipo SVG oficial de Qurio integrado en `favicon.svg` (cilindro relacional en capas con núcleo verde esmeralda activo).
  * **Estructura Estricta bajo Atomic Design Pragmático:**
    * **Átomos (`src/components/atoms/`):**
      * `Button`: 6 variantes (`primary`, `secondary`, `emerald`, `ghost`, `outline`, `danger`), soporte de estados de carga, iconos y atajo de teclado integrado (`kbdShortcut`).
      * `Badge`: Variantes cromáticas (`cyan`, `emerald`, `amber`, `error`, `mono`, `default`) con opacidad al 10% y borde contrastado.
      * `TextInput`: Entrada con foco luminiscente y variantes de iconos laterales.
      * `KbdShortcut`: Visualizador de combinación de teclas en `JetBrains Mono`.
      * `RadioTab`: Selector de pestaña/segmento interactivo con punto activo.
    * **Moléculas (`src/components/molecules/`):**
      * `SearchInput`: Campo de búsqueda con atajo global `⌘K` y botón de limpieza rápida.
      * `StreakPill`: Cápsula de racha con llama animada y conteo en `JetBrains Mono`.
      * `FormField`: Formulario con validación rigurosa inline (`#ffb4ab`), cumpliendo con la regla Anti-AI Slop (cero `alert()`).
      * `MetricTile`: Métrica de estación de trabajo con tipografía técnica y acentos cromáticos.
    * **Organismos (`src/components/organisms/`):**
      * `SidebarNav`: Navegación lateral persistente y colapsable, con indicador de base de datos en vivo (*PostgreSQL 16 • Online*), avatar de estudiante y barra de progreso de XP.
      * `TopHeader`: Barra superior con desenfoque (`backdrop-blur-xl`), buscador integrado, contador de XP, cápsula de racha y campana de notificaciones.
    * **Plantillas (`src/components/templates/`):**
      * `DashboardLayout`: Estructura general con navegación desacoplada y área de trabajo adaptable.
      * `WorkspaceLayout`: Layout de 2 paneles (30% consigna / 70% editor y data grid) con adaptación responsiva a móvil mediante pestañas apiladas (*Consigna*, *Editor SQL*, *Resultados*).
  * **Autenticación e Integración:**
    * Módulo de cliente `@supabase/supabase-js` con fallback seguro local.
    * Hook reactivo `useAuth` con sincronización de perfiles, niveles y rachas.
* **Verificación y Calidad:**
  * Compilación TypeScript (`tsc`) sin errores con tipado estricto.
  * Build de producción Vite completado exitosamente en 5.67s.

---

### [2026-11-08] — Entrada 10: Fase 4 — Flujo End-to-End del Ejercicio (IDE, Monaco & Evaluación)
* **Rama:** `feat/exercise-ide-flow`
* **Entregables de Flujo de Interacción:**
  * **Integración de Monaco Editor:**
    * Componente organismo [`MonacoEditorPanel`](../apps/web/src/components/organisms/MonacoEditorPanel/MonacoEditorPanel.tsx) con tema oscuro oficial `qurio-dark` (fondo `#0B1020`, cursor cyan `#38BDF8`, keywords cyan, strings esmeralda, números ámbar).
    * Tipografía `JetBrains Mono` con numeración limpia y padding técnico.
    * Atajo de teclado nativo `⌘ + Enter` / `Ctrl + Enter` mapeado directamente a la función de ejecución/envío.
    * Barra de herramientas con formateador automático de palabras reservadas SQL y restablecimiento de código.
  * **Visualizador Tabular de Resultados de Alta Fidelidad:**
    * Componente organismo [`DataGridResults`](../apps/web/src/components/organisms/DataGridResults/DataGridResults.tsx).
    * Cabeceras con nombre de columna y tipo de dato inferido (`VARCHAR`, `INT`, `DECIMAL`) en `JetBrains Mono`.
    * Celdas de datos con gutters numerados, formateo condicional de valores numéricos, booleanos y chips tenues cursivos para `NULL`.
    * Visualizador descriptivo de discrepancias semánticas (`DiffResult`) cuando la consulta del estudiante difiere de la solución esperada.
    * Mensajes de error del motor de base de datos o bloqueos de seguridad del sandbox presentados en caja de terminal inline (cero alertas del navegador).
  * **Panel de Especificación y Pistas Progresivas:**
    * Componente organismo [`ExerciseSpecPanel`](../apps/web/src/components/organisms/ExerciseSpecPanel/ExerciseSpecPanel.tsx).
    * Enunciado narrativo y objetivos técnicos del reto.
    * Acordeón interactivo con el esquema relacional (`clientes`, `pedidos`, `productos`, `categorias`).
    * Sistema de pistas progresivas con cálculo y visualización transparente de penalización de XP (-15% por pista).
  * **Modal de Recompensa y Avance:**
    * Componente molécula [`SuccessModal`](../apps/web/src/components/molecules/SuccessModal/SuccessModal.tsx).
    * Notificación instantánea de reto superado, medalla esmeralda, XP ganado, tiempo de ejecución en sandbox y botón de avance inmediato al siguiente reto del currículum.
  * **Cliente de Integración API:**
    * Módulo [`apps/web/src/lib/api.ts`](../apps/web/src/lib/api.ts) conectando el frontend con los endpoints de FastAPI (`POST /api/v1/exercises/{id}/submit`, `POST /api/v1/playground/execute`, `GET /api/v1/exercises`, `GET /api/v1/health`).
    * Fallback resiliente offline con los ejercicios semilla.
* **Pruebas y Verificación del Ciclo Completo:**
  * Build de producción Vite completado exitosamente en **6.91s** con cero errores de TypeScript.
  * Verificación en vivo: API FastAPI respondiendo `healthy` en el puerto 8000 con el PostgreSQL Sandbox Docker en puerto 5433, y frontend Vite activo en el puerto 5173.

---

### [2026-11-09] — Entrada 11: Refinamiento Visual y Desaturación de Interfaz (Anti-Clutter)
* **Rama:** `feat/ui-refinement-and-desaturation`
* **Motivación y Diagnóstico:**
  * Retroalimentación del usuario sobre fatiga visual y sensación de interfaz sobrecargada/saturada.
  * Diagnóstico técnico identificó: 5 colores neón compitiendo a la vez (Cyan, Esmeralda, Ámbar, Índigo, Salmón), más de 10 cápsulas/píldoras redondeadas simultáneas, "síndrome de caja dentro de caja" en el inspector de esquemas, y métricas triplicadas (racha y XP en Sidebar, Header y Bento Grid a la vez).
* **Soluciones Implementadas:**
  * **Regla 85-10-5 de Color:** 85% fondo pizarra neutral oscuro profundo (`surface/30` - `surface/70`), 10% identidad de marca (índigo tenue/cyan técnico), 5% colores semánticos (verde/rojo reservados exclusivamente para aprobados/errores de ejecución SQL).
  * **`TopHeader`:** Altura reducida de `h-16` a `h-14` (3.5rem); eliminación de las cápsulas redundantes de racha y XP (dejando solo contexto de ruta, buscador sutil `⌘K`, campana y avatar limpio).
  * **`SidebarNav`:** Reemplazo del botón gigante de 3 capas de base de datos por un indicador discreto con punto esmeralda tenue (`pg:16 sandbox`); remoción del badge estridente `Live` en SQL Playground; simplificación de la tarjeta de usuario en el pie.
  * **`MetricTile`:** Eliminación del arcoíris fluorescente; adopción de tarjetas oscuras uniformes en tono pizarra neutral con números de ancho fijo legibles y etiquetas atenuadas.
  * **`ExerciseSpecPanel`:** Eliminación de los badges individuales con bordes pesados por columna; sustitución por una lista tabular limpia tipo DataGrip/TablePlus con tipos de datos atenuados en monoespaciado.
  * **`DataGridResults` y `App.tsx`:** Suavizado del resplandor de fondo (`blur-2xl bg-primary/[0.04]`), eliminación de redundancias y persistencia de visualización tabular del resultado del usuario ante cualquier consulta ejecutada.
* **Verificación de Calidad:**
  * Compilación TypeScript estricta y empaquetado de producción con Vite (`built in 5.73s`, 0 errores).

---

### [2026-11-09] — Entrada 12: Fase 5 — Catálogo, Playground & Gamificación
* **Rama:** `feat/curriculum-and-gamification`
* **Entregables de la Fase 5:**
  * **Rutas Formativas & Syllabus Interactivo (`/tracks`):**
    * Componente molécula [`TrackCard`](../apps/web/src/components/molecules/TrackCard/TrackCard.tsx): tarjetas de rutas (*SQL Foundations*, *Relational SQL*, *Advanced Queries*) con porcentaje de completitud, horas estimadas y badges.
    * Componente molécula [`ModuleAccordion`](../apps/web/src/components/molecules/ModuleAccordion/ModuleAccordion.tsx): módulos colapsables con listado de retos, estados de resolución, dificultad y botón de acción directa.
    * Componente organismo [`TracksView`](../apps/web/src/components/organisms/TracksView/TracksView.tsx): catálogo completo que permite explorar y saltar directamente al IDE de cualquier reto del currículum.
  * **SQL Playground Libre (`/playground`):**
    * Componente molécula [`SchemaTableItem`](../apps/web/src/components/molecules/SchemaTableItem/SchemaTableItem.tsx): explorador de esquemas con 10 tablas relacionales (`clientes`, `pedidos`, `productos`, etc.), recuento de filas, claves primarias/foráneas y botón de consulta rápida (`SELECT * LIMIT 10`).
    * Componente organismo [`SqlPlaygroundView`](../apps/web/src/components/organisms/SqlPlaygroundView/SqlPlaygroundView.tsx): estación de experimentación con plantillas SQL, Monaco Editor con atajo `⌘ + Enter`, ejecución contra el sandbox Docker y visualizador tabular [`DataGridResults`](../apps/web/src/components/organisms/DataGridResults/DataGridResults.tsx).
  * **Logros & Rangos de Ingeniería (`/achievements`):**
    * Componente molécula [`AchievementCard`](../apps/web/src/components/molecules/AchievementCard/AchievementCard.tsx): medallas técnicas con iconos temáticos, cálculo de XP, barras de progreso y estado desbloqueado/bloqueado.
    * Componente organismo [`AchievementsView`](../apps/web/src/components/organisms/AchievementsView/AchievementsView.tsx): filtrado por pestañas (*Todos*, *Progreso*, *Habilidad*, *Constancia*) y resumen de insignias.
  * **Perfil del Estudiante & Auditoría (`/profile`):**
    * Componente organismo [`UserProfileView`](../apps/web/src/components/organisms/UserProfileView/UserProfileView.tsx): tarjeta técnica de usuario, barra de nivel (progreso hacia Nivel 3), mapa de calor de práctica de 30 días y log de auditoría con historial de consultas locales persistentes.
  * **Integración y Títulos Dinámicos:**
    * Cableado completo en [`App.tsx`](../apps/web/src/App.tsx) manteniendo estricto cumplimiento de **Atomic Design Pragmático** y **Anti-AI Slop** (títulos dinámicos de pestaña, manejo de errores en terminal y cero dependencias huérfanas).
* **Verificación de Calidad:**
  * Compilación TypeScript estricta y empaquetado de producción con Vite (`built in 5.38s`, 0 errores).

---

### [2026-11-09] — Entrada 13: Refinamiento de UX y Ergonomía del SQL Playground
* **Rama:** `fix/sql-playground-ux-polish`
* **Diagnóstico de los Problemas Visuales:**
  * **Botón Duplicado:** Existía un botón morado `[Ejecutar Consulta ⌘↵]` en la cabecera superior y otro idéntico `[Ejecutar Query ⌘↵]` en la barra de herramientas del editor Monaco a escasos píxeles de distancia.
  * **Mensaje Inapropiado de Reto Superado:** En una consulta ad-hoc de exploración, [`DataGridResults`](../apps/web/src/components/organisms/DataGridResults/DataGridResults.tsx) mostraba `SOLUCIÓN VÁLIDA` y un banner verde festivo de `¡Reto Superado con Éxito!`, lo cual no tiene sentido en un Playground libre donde no hay un reto que evaluar.
  * **Tablas Cortadas & Scroll Anidado:** La lista de tablas en la barra lateral izquierda tenía un `max-h-64` y el bloque `Plantillas Rápidas` le cortaba el paso visual a la mitad de `pedidos` y `detalle_pedidos`.
  * **Doble Scroll de Ventana:** La vista estaba restringida por `max-w-7xl` con `pt-20` y `pb-12`, generando barras de scroll tanto a nivel del navegador como dentro de los paneles.
* **Soluciones Implementadas:**
  * **Eliminación del Botón Duplicado:** Se retiró el botón superior redundante, dejando el botón contextual del editor en `MonacoEditorPanel`.
  * **Modo Playground en DataGrid (`isPlayground={true}`):** Se suprimió el banner de reto superado para consultas libres, dejando una presentación limpia tipo *DataGrip* / *Supabase Studio* con indicador sobrio `EJECUTADO` y métrica de latencia real.
  * **Pestañas en el Panel Lateral (`[Tablas (10)]` y `[Plantillas (4)]`):** Se separaron las tablas del esquema y las plantillas de consulta en pestañas con botón segmentado, permitiendo que la lista de tablas aproveche el 100% de la altura sin cortes.
  * **Ajuste de Workbench de Pantalla Completa:** `DashboardLayout` ahora detecta `currentPath === 'playground'` para suprimir el límite artificial `max-w-7xl` y ajustar la altura exacta a `100vh` sin barras de scroll en la ventana.
* **Verificación de Calidad:**
  * Compilación TypeScript estricta y empaquetado de producción con Vite (`built in 5.48s`, 0 errores).

---

### [2026-11-09] — Entrada 14: Fase 6 — Autenticidad, Calidad & Estándares Anti-AI Slop
* **Rama:** `feat/authenticity-and-polish`
* **Cumplimiento Integral de Directrices de Ingeniería ([`AGENTS.md`](../AGENTS.md)):**
  * **Página 404 Personalizada con Metáfora SQL:**
    * Componente organismo [`NotFoundView`](../apps/web/src/components/organisms/NotFoundView/NotFoundView.tsx) estilizado bajo *Terminal Glow Minimal*.
    * Simula una consola interactiva de PostgreSQL con código de error estándar `SQLSTATE 42P01: relation does not exist in schema public` y sugerencia de ayuda (`HINT`).
    * Proporciona botones de acción inmediata para volver al Dashboard, explorar Rutas o abrir el SQL Playground.
  * **Favicon e Identidad de Marca Oficial SVG:**
    * Creado el isotipo matemático puro [`apps/web/public/favicon.svg`](../apps/web/public/favicon.svg) (cilindro relacional en capas con núcleo verde esmeralda activo) y vinculado en `apps/web/index.html`.
  * **Open Graph (OG Tags) & Previsualización Social:**
    * Creado el activo vectorial oficial [`apps/web/public/og-preview.svg`](../apps/web/public/og-preview.svg) en estética oscura `#0B1020` con el lema institucional: *«Aprende SQL. Piensa en queries.»*.
    * Etiquetas `og:title`, `og:description`, `og:image`, `theme-color: #0B1020` y tarjetas Twitter configuradas en `index.html`.
  * **Contacto Transparente y Términos Claros (Cero Relleno):**
    * Integrado el modal molécula [`PrivacyModal`](../apps/web/src/components/molecules/PrivacyModal/PrivacyModal.tsx) explicando de forma transparente y humana la ausencia de cookies de rastreo y el aislamiento en sandbox.
    * Pie de página técnico en [`DashboardLayout`](../apps/web/src/components/templates/DashboardLayout/DashboardLayout.tsx) con enlace directo al repositorio oficial `https://github.com/ErickKNT/qurio` (sin direcciones postales ficticias).
  * **Adaptabilidad Responsiva Móvil y Accesibilidad (a11y):**
    * Verificado el sistema de pestañas apiladas (*Consigna*, *Editor SQL*, *Resultados*) en [`WorkspaceLayout`](../apps/web/src/components/templates/WorkspaceLayout/WorkspaceLayout.tsx) para pantallas móviles y tablets.
    * Textos alternativos (`alt`) descriptivos en el 100% de avatares e imágenes y atajos de teclado documentados (`⌘ + Enter`).
* **Verificación de Calidad:**
  * Compilación TypeScript estricta y empaquetado de producción con Vite (`built in 6.23s`, 0 errores).

---

### [2026-11-09] — Entrada 15: Soporte para Tema Claro/Oscuro y README Oficial de GitHub
* **Rama:** `feat/theme-support-and-readme`
* **Entregables de Temas y Documentación:**
  * **Tokens Dinámicos y Variables CSS para Tailwind:**
    * Re-arquitectura de [`apps/web/src/index.css`](../apps/web/src/index.css) con variables en canales RGB (`--color-canvas`, `--color-surface`, `--color-surface-subtle`, `--color-border-subtle`, `--color-border-focus`, `--color-text-main`, `--color-text-muted`, etc.) para `:root` (tema claro) y `.dark` (tema oscuro).
    * Actualización de [`apps/web/tailwind.config.js`](../apps/web/tailwind.config.js) para utilizar `rgb(var(--color-...) / <alpha-value>)`, permitiendo compatibilidad total con modificadores de opacidad de Tailwind (ej. `bg-surface/70`, `border-border-subtle/50`).
  * **Hook Reactivo y Persistencia (`useTheme`):**
    * Módulo [`apps/web/src/hooks/useTheme.ts`](../apps/web/src/hooks/useTheme.ts) con almacenamiento en `localStorage` (`qurio_theme`), detección de `prefers-color-scheme`, eventos custom `qurio-theme-change` y listeners a cambios del sistema operativo.
  * **Controles Visuales de Alternancia (Toggle Sol / Luna):**
    * Botón integrado en la barra de herramientas superior [`TopHeader`](../apps/web/src/components/organisms/TopHeader/TopHeader.tsx).
    * Botón integrado en la cabecera del espacio de trabajo [`WorkspaceLayout`](../apps/web/src/components/templates/WorkspaceLayout/WorkspaceLayout.tsx) en [`App.tsx`](../apps/web/src/App.tsx).
  * **Temas Reactivos en Monaco Editor:**
    * Actualización de [`MonacoEditorPanel`](../apps/web/src/components/organisms/MonacoEditorPanel/MonacoEditorPanel.tsx) definiendo el tema claro oficial `qurio-light` (fondo `#F8FAFC`, cursor cyan `#0284C7`, palabras reservadas azul/índigo, strings verde oscuro, comentarios grises).
    * Cambio reactivo del editor mediante `monaco.editor.setTheme()` cuando cambia `isDark`.
  * **Script Anti-Parpadeo (Anti-FOUC):**
    * Script embebido en `<head>` de [`apps/web/index.html`](../apps/web/index.html) para inyectar la clase `dark` antes del primer render del DOM.
  * **README.md Oficial y Exhaustivo:**
    * Documentación técnica completa en [`README.md`](../README.md) con badges oficiales, diagramas Mermaid de arquitectura global y flujo de evaluación semántica, resumen del dataset de 10 tablas, guía de instalación paso a paso, suite de pruebas y estándares de ingeniería.
* **Verificación de Calidad:**
  * Compilación TypeScript estricta y empaquetado de producción con Vite (`built in 5.96s`, 0 errores).

---

### [2026-11-09] — Entrada 16: Corrección Integral de Tema (ThemeProvider y Mutación Síncrona DOM)
* **Rama:** `main`
* **Diagnóstico del Fallo de Cambio de Tema:**
  * La implementación previa de `useTheme` utilizaba instancias aisladas de `useState` en cada componente (`TopHeader`, `App`, `MonacoEditorPanel`) coordinadas por eventos custom en `window`.
  * En React 18 con `StrictMode` en desarrollo, el ciclo de montaje/desmontaje generaba desincronización de estados y desenganche de escuchadores.
  * No existía un `ThemeProvider` unificado como único origen de la verdad en el árbol de componentes.
* **Soluciones Implementadas:**
  * **`ThemeProvider` y `ThemeContext` Reactivo:** Creado [`apps/web/src/hooks/useTheme.tsx`](../apps/web/src/hooks/useTheme.tsx) y envuelto en [`apps/web/src/main.tsx`](../apps/web/src/main.tsx), garantizando un único estado global para toda la aplicación.
  * **Mutación Síncrona del DOM:** `toggleTheme` y `setTheme` ejecutan inmediatamente la mutación de `document.documentElement` (`classList.toggle('dark')`, `classList.toggle('light')`, `style.colorScheme`), actualizando tanto el CSS nativo como Tailwind y persistiendo en `localStorage` sin condiciones de carrera.
  * **Tokens CSS con Alta Especificidad:** Añadidas reglas explícitas `html.light, :root` y `html.dark, .dark` en [`apps/web/src/index.css`](../apps/web/src/index.css) con transición suave (`transition: background-color 0.2s ease, color 0.2s ease`).
  * **Atributos de Botón y Clases de Color:** Añadido `type="button"` a los botones de alternancia en `TopHeader` y `WorkspaceLayout`, corrigiendo la clase inexistente `text-amber-accent` a `text-amber-streak`.
* **Verificación de Calidad:**
  * Compilación TypeScript y empaquetado de producción Vite verificado exitosamente (`built in 5.99s`, 0 errores).
  * Servidor Vite dev reiniciado y activo en `http://127.0.0.1:5173`.
  * Commit y sincronización con GitHub completados.

---

### [2026-11-09] — Entrada 17: Enriquecimiento Cromático Equilibrado (Tasteful Color Polish)
* **Rama:** `main`
* **Objetivo:** Responder a la retroalimentación del usuario respecto a dotar de vida cromática y calidez visual a la interfaz, evitando tanto la monotonía grisácea plana como la saturación excesiva de luces de neón previas.
* **Soluciones Implementadas:**
  * **Sistema de Acentos en `MetricTile`:**
    * Añadido soporte tipado de acentos funcionales (`accent="purple" | "indigo" | "amber" | "cyan" | "emerald"`).
    * Cada métrica cuenta con un contenedor cuadrado de icono tintado con borde sutil al 25% y resplandor al hover (`group-hover:shadow-[...]`), haciendo que las estadísticas de nivel, XP, racha, consultas y éxito sean reconocibles de un solo vistazo.
  * **`SidebarNav`:**
    * Isotipo con degradado armónico tricolor (`from-primary/15 via-cyan-accent/10 to-emerald/15`).
    * Elemento activo con píldora izquierda vertical de acento (`bg-primary`), fondo tintado (`bg-primary/10`) y borde luminiscente sutil.
    * Iconos de navegación con colores temáticos según contexto funcional (Playground: cyan, Logros: ámbar, Perfil: púrpura, Rutas/Dashboard: índigo).
    * Barra de XP en pie con gradiente fluido `from-primary via-indigo-500 to-cyan-accent`.
  * **Hero Banner del Dashboard:**
    * Fondo con sutil degradado radial ambiental (`from-surface via-surface to-primary/[0.04]`) y resplandores de desenfoque difuminado (3xl) no invasivos.
    * Cápsula de estado de ruta en esmeralda vivo (`bg-emerald/10 text-emerald-600 dark:text-emerald font-medium`).
  * **`AchievementCard` & `TrackCard`:**
    * Iconos de medallas con fondos temáticos según categoría (*habilidad*, *constancia*, *progreso*).
    * Badges de rutas con variantes cromáticas según dificultad (Foundations: cyan, Relational: índigo, Advanced: ámbar).
  * **`TopHeader` & Playground:**
    * Indicador de sección con punto primario activo.
    * Botón de acceso a Playground con píldora cyan suave (`bg-cyan-accent/10`).
* **Verificación de Calidad:**
  * Compilación TypeScript estricta y empaquetado de producción con Vite (`built in 5.43s`, 0 errores).
  * Sincronización exitosa en GitHub.

---

### [2026-11-09] — Entrada 18: Persistencia Real de Progreso y Autenticación con Supabase Cloud (Fase 7)
* **Rama:** `feat/supabase-auth-and-persistence`
* **Objetivo:** Implementar la capa de autenticación de usuarios (Supabase Auth con tokens JWT) y la persistencia de intentos de resolución, XP acumulado, niveles, rachas y estado de ejercicios completados en Supabase Cloud, garantizando resiliencia y funcionamiento transparente offline / demo local sin bloquear el flujo pedagógico.
* **Entregables Técnicos:**
  * **Motor de Persistencia Híbrida (`apps/web/src/lib/persistence.ts`):**
    * Servicio desacoplado que gestiona la escritura y lectura dual (Supabase Cloud + LocalStorage).
    * `recordAttempt`: Inserta cada ejecución en la tabla `exercise_attempts` (`user_id`, `exercise_id`, `submitted_sql`, `status`, `execution_time_ms`, `hints_used`, `xp_awarded`, `error_message`). Si el reto es aprobado (`PASSED`), actualiza automáticamente `xp` y `level` en `user_profiles` e incrementa la actividad en `user_daily_activity`.
    * `getCompletedExerciseIds`: Consulta los IDs de ejercicios resueltos con éxito por el usuario autenticado (o desde `localStorage` si opera en local/demo).
    * `updateProfile`: Actualiza perfiles tanto en la nube como en almacenamiento local.
  * **Hook de Autenticación Reactivo (`apps/web/src/hooks/useAuth.ts`):**
    * Soporte para `signIn`, `signUp` y `signOut`.
    * En `signUp` y primer inicio de sesión, inserta y mapea automáticamente el perfil del usuario en la tabla `user_profiles` de Supabase a partir de los metadatos de autenticación.
    * Mapeo estricto entre el esquema relacional de Supabase (`xp`, `level`) y los tipos TypeScript del frontend (`total_xp`, `current_level`).
    * Provee indicadores booleanos `isCloudAuth` (sesión activa contra Supabase) e `isDemoMode` (modo demostración local sin credenciales).
  * **Molécula `AuthModal` (`apps/web/src/components/molecules/AuthModal/AuthModal.tsx`):**
    * Pestañas estilizadas bajo *Terminal Glow Minimal* para alternar entre "Iniciar Sesión" y "Crear Cuenta".
    * Formularios integrados con `FormField` con validación inline estricta (Anti-AI Slop: cero alertas nativas `alert()`).
    * Badge de estado de conexión JWT y protección criptográfica en pie del modal.
  * **Integración en Organismos y Plantillas:**
    * `TopHeader`: Botón de avatar de usuario que despliega el modal de autenticación o muestra el estado de sesión.
    * `WorkspaceLayout`: Incorporación del avatar y gatillo de sesión en la barra de herramientas del IDE para que el usuario pueda autenticarse sin salir de su ejercicio.
    * `UserProfileView`: Indicador visual de estado de cuenta (`Supabase Cloud` / `Local / Offline`) y botón de acción para gestionar sesión o sincronizar progreso.
  * **Flujo End-to-End de Evaluación y Persistencia en `App.tsx`:**
    * En `handleExecuteSolution`, cada intento evaluado en el Sandbox Docker se persiste inmediatamente vía `persistence.recordAttempt`.
    * Cuando el estado es `PASSED`, se calcula el nuevo nivel y XP, se actualiza el perfil en memoria y en la base de datos, se marca el ejercicio como completado en el currículum y se actualizan los contadores de progreso en las rutas de aprendizaje (`tracks`).
    * En el montaje inicial, sincroniza los retos completados previamente por el usuario y los refleja en toda la aplicación.
* **Verificación de Calidad y Estándares:**
  * Compilación TypeScript estricta y empaquetado de producción con Vite verificado al 100% (`built in 5.42s`, 0 errores).
  * FastAPI corriendo en puerto 8000 con respuesta HTTP 200 en `/docs`.
  * Vite dev server activo en puerto 5173 con respuesta HTTP 200.
  * Docker sandbox PostgreSQL activo en puerto 5433.
* **Control de Versiones:**
  * Commits atómicos en la rama `feat/supabase-auth-and-persistence`.
  * Fusión (`merge --no-ff`) hacia la rama `main` y sincronización con GitHub (`git push origin main`).

---

### [2026-11-09] — Entrada 19: Pedagogía Interactiva y Enriquecimiento Didáctico al Estilo SQLBolt (Fase 8)
* **Rama:** `feat/interactive-pedagogy-and-sqlbolt-learning`
* **Objetivo:** Incorporar las mejores lecciones de diseño instruccional y pedagógico de la plataforma de referencia **SQLBolt**, elevando la experiencia de resolución de retos en Qurio con micro-teoría contextualizada, previsualización de datos de muestra y checklists de sub-objetivos progresivos.
* **Entregables Técnicos:**
  * **Ampliación de Esquemas y Modelos:**
    * Backend FastAPI: Creados `ExerciseConcept` y `SampleTableData` en [`apps/api/app/modules/curriculum/seed_data.py`](../apps/api/app/modules/curriculum/seed_data.py), enriqueciendo todos los ejercicios con explicaciones conceptuales, bloques de sintaxis formateados, notas de orden de ejecución en PostgreSQL y tablas de datos de muestra.
    * Frontend React: Agregados los tipos correspondientes en [`apps/web/src/types/index.ts`](../apps/web/src/types/index.ts) y catálogo enriquecido en [`apps/web/src/lib/api.ts`](../apps/web/src/lib/api.ts).
  * **Re-arquitectura de `ExerciseSpecPanel` ([`apps/web/src/components/organisms/ExerciseSpecPanel/ExerciseSpecPanel.tsx`](../apps/web/src/components/organisms/ExerciseSpecPanel/ExerciseSpecPanel.tsx)):**
    * **Pestaña `Guía & Reto`:**
      * Tarjeta de **Concepto Clave & Sintaxis**: Micro-aprendizaje directo al grano con caja de código en `JetBrains Mono`, puntos clave y píldora explicativa de orden de ejecución (`FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY`).
      * Consigna de negocio clara con enlace directo a la previsualización de datos.
      * Checklist interactivo de **Sub-Objetivos**: Permite al estudiante verificar el cumplimiento paso a paso de cada requisito de la consulta.
    * **Pestaña `Muestra de Datos` (Sample Data Preview):**
      * Muestra una cuadrícula de datos reales con las primeras 4–5 filas del Sandbox de PostgreSQL para las tablas involucradas en el reto (`productos`, `clientes`, `pedidos`, `categorias`).
      * Selector dinámico multi-tabla para retos con JOINs.
      * Función de copiado rápido de identificadores de columna en un clic para acelerar la escritura en Monaco Editor.
    * **Pestaña `Esquema`:** Inspección completa de nombres de columna, tipos y claves del schema public.
    * **Pestaña `Pistas`:** Revelación progresiva de pistas con penalización controlada de XP.
* **Verificación de Calidad y Estándares:**
  * Suite completa de pruebas de backend con Pytest pasando al 100% (26 tests en 0.13s).
  * Compilación estricta TypeScript y empaquetado de producción con Vite (`built in 5.60s`, 0 errores).
  * Servidores FastAPI (8000), Vite (5173) y Docker PostgreSQL (5433) activos y respondiendo correctamente.
* **Control de Versiones:**
  * Commit en la rama `feat/interactive-pedagogy-and-sqlbolt-learning`.
  * Fusión (`merge --no-ff`) hacia `main` y sincronización con GitHub (`git push origin main`).
  * Fix de UX: Desactivación permanente del modal superpuesto `SuccessModal` al evaluar soluciones; los resultados, XP otorgado y botón de avance al siguiente reto se presentan de forma no invasiva inline en `DataGridResults`, garantizando visibilidad total de la tabla de resultados.

---

### [2026-11-09] — Entrada 20: Autocompletado Inteligente en Monaco Editor y Resolución de Alias SQL
* **Rama:** `feat/monaco-sql-intellisense-and-aliases`
* **Objetivo:** Dotar a Monaco Editor de capacidades de autocompletado profesional tipo IDE (DataGrip / VS Code), sugiriendo palabras clave SQL en mayúsculas mientras el usuario teclea, nombres de tablas relacionales del dataset `Ecommerce_Production_DB`, nombres de columnas tipadas y resolución dinámica de alias de tabla (`c.`, `p.`, `dp.`).
* **Entregables Técnicos:**
  * **Motor de Autocompletado (`apps/web/src/components/organisms/MonacoEditorPanel/sqlCompleter.ts`):**
    * `registerSqlCompletionProvider`: Registra un proveedor en `monaco.languages` con soporte para caracteres disparadores (`.`, espacio, paréntesis).
    * `extractTableAliases`: Analizador léxico ligero que examina las cláusulas `FROM` y `JOIN` del búfer SQL para construir un mapa dinámico de alias (`Map<alias, tableName>`), filtrando palabras reservadas.
    * **Autocompletado con Punto (`alias.` / `tabla.`):** Al escribir `c.` o `clientes.`, detecta el alias, busca la tabla en `ECOMMERCE_TABLES_SCHEMA` y sugiere exclusivamente sus columnas (`cliente_id`, `nombre`, `apellido`, `email`, etc.) con sus tipos PostgreSQL e indicadores `[PK]` y `[FK]`.
    * **Autocompletado General:** Sugiere palabras clave SQL (`SELECT`, `FROM`, `WHERE`, `INNER JOIN`, `GROUP BY`, `COUNT`, `ROW_NUMBER`, etc.), nombres de tablas con número de filas y columnas del esquema con priorización según las tablas mencionadas en la consulta.
  * **Configuración del Editor ([`MonacoEditorPanel.tsx`](../apps/web/src/components/organisms/MonacoEditorPanel/MonacoEditorPanel.tsx)):**
    * Activación de `quickSuggestions` (other: true), `suggestOnTriggerCharacters`, `acceptSuggestionOnEnter: 'smart'` y `tabCompletion: 'on'` para que las sugerencias aparezcan de forma fluida a medida que el usuario escribe sin necesidad de presionar `Ctrl + Espacio`.
* **Verificación de Calidad:**
  * Compilación TypeScript estricta y build de producción con Vite (`built in 5.53s`, 0 errores).
  * Pruebas de funcionamiento del autocompletado verificado en caliente con Vite dev server.
* **Control de Versiones:**
  * Commit en la rama `feat/monaco-sql-intellisense-and-aliases`.
  * Fusión (`merge --no-ff`) hacia `main` y sincronización con GitHub (`git push origin main`).

---

### [2026-11-09] — Entrada 21: Experiencia de Autenticación, Toggle de Contraseña y Vistas del Sistema
* **Rama:** `feat/auth-experience-and-custom-redirects`
* **Objetivo:** Perfeccionar la experiencia de usuario en autenticación incorporando alternancia interactiva para ver y ocultar contraseñas, flujo de recuperación de contraseña ("¿Olvidaste tu contraseña?"), y páginas temáticas del sistema para la confirmación de correo y restablecimiento de contraseña en Supabase Cloud.
* **Entregables Técnicos:**
  * **Toggle de Visibilidad de Contraseña:**
    * Integrado botón de acción con iconos `Eye` / `EyeOff` en [`AuthModal.tsx`](../apps/web/src/components/molecules/AuthModal/AuthModal.tsx) sobre el átomo `FormField`, permitiendo inspeccionar la contraseña tecleada tanto en registro como en login.
  * **Flujo de Recuperación de Contraseña (`forgot` mode):**
    * Enlace *"¿Olvidaste tu contraseña?"* en la pestaña de inicio de sesión de `AuthModal`.
    * Vista dedicada para solicitar restablecimiento con botón *"Enviar Enlace de Recuperación"* conectado a `supabase.auth.resetPasswordForEmail`.
  * **Página Temática del Sistema para Verificación de Correo ([`AuthConfirmView.tsx`](../apps/web/src/components/organisms/AuthConfirmView/AuthConfirmView.tsx)):**
    * Al hacer clic en el enlace del correo de Supabase, el usuario aterriza en una vista nativa de Qurio con diseño *Terminal Glow Minimal*.
    * Isotipo animado con pulso esmeralda, ficha técnica de auditoría (`email_confirmed: TRUE`, sesión JWT firmada, rol `readonly_student`) y acceso directo al Dashboard.
  * **Página Temática para Restablecer Contraseña ([`ResetPasswordView.tsx`](../apps/web/src/components/organisms/ResetPasswordView/ResetPasswordView.tsx)):**
    * Formulario nativo con nueva contraseña y confirmación (ambas con toggle `Eye/EyeOff`), validación de coincidencia y actualización de credenciales vía `supabase.auth.updateUser`.
  * **Enrutamiento y Detección de Redirecciones en [`App.tsx`](../apps/web/src/App.tsx):**
    * Listener reactivo a `hashchange` y parámetros de URL para capturar automáticamente `type=signup`, `auth-confirm`, `type=recovery` y `reset-password`.
    * Títulos dinámicos de navegador actualizados (`Verificación de Cuenta | Qurio`, `Restablecer Contraseña | Qurio`).
* **Verificación de Calidad:**
  * Compilación TypeScript estricta y empaquetado de producción con Vite verificado al 100% (`built in 5.50s`, 0 errores).
  * Servidores FastAPI y Vite activos en sus respectivos puertos.
* **Control de Versiones:**
  * Commit en la rama `feat/auth-experience-and-custom-redirects`.
  * Fusión (`merge --no-ff`) hacia `main` y sincronización con GitHub (`git push origin main`).

### Entrada 22 — Desmontaje Definitivo del Modal Overlay de Victoria y Fusión a Main
* **Fecha:** 2026-11-09
* **Objetivo:** Eliminar por completo el componente `SuccessModal` del flujo de ejecución del ejercicio para asegurar que la tabla de resultados de la consulta permanezca 100% visible sin ningún backdrop opaco. Consolidar todas las mejoras de autenticación en `main`.
* **Cambios Clave:**
  * Removido el estado `successModalOpen` y el nodo `<SuccessModal>` en [`apps/web/src/App.tsx`](../apps/web/src/App.tsx).
  * Todo el feedback de victoria se delega exclusivamente al banner inline de [`DataGridResults.tsx`](../apps/web/src/components/organisms/DataGridResults/DataGridResults.tsx) con badge verde esmeralda, ganancia de XP y botón interactivo "Siguiente Reto", preservando la tabla de datos intacta e interactiva.
  * Verificación de build de producción con Vite (`built in 5.62s`) y 26/26 pruebas de backend pasando en 0.13s.
* **Control de Versiones:**
  * Commits consolidados y fusionados con `git merge --no-ff feat/auth-experience-and-custom-redirects` hacia `main`.
  * Sincronizado en GitHub (`git push origin main`).

### Entrada 23 — Arquitectura Canónica de Autenticación React (AuthProvider), Inicio y Cierre de Sesión Real
* **Fecha:** 2026-11-09
* **Objetivo:** Implementar un flujo 100% funcional y reactivo de inicio (`signIn`) y cierre de sesión (`signOut`) con Supabase Cloud, eliminando perfiles simulados estáticos y permitiendo a los usuarios autenticarse y desautenticarse con reflejo instantáneo en toda la interfaz.
* **Cambios Clave:**
  * **Migración a React Context (`AuthProvider`):** En [`apps/web/src/hooks/useAuth.tsx`](../apps/web/src/hooks/useAuth.tsx) se creó el contexto canónico de autenticación envolviendo la aplicación en [`main.tsx`](../apps/web/src/main.tsx). Todos los componentes comparten una única fuente de verdad reactiva sin escuchas duplicadas.
  * **Flujo de Inicio de Sesión (`signIn`):** Validación real con `supabase.auth.signInWithPassword`, traducción de errores frecuentes (credenciales erróneas, cuenta sin verificar) y sincronización del perfil real desde `public.user_profiles`.
  * **Flujo de Cierre de Sesión (`signOut`):** Llamada real a `supabase.auth.signOut()`, purga de tokens JWT de sesión y limpieza de almacenamiento local (`clearLocalProfile()`), regresando instantáneamente al estado de Invitado.
  * **Estado de Invitado vs Autenticado en UI:**
    * [`TopHeader.tsx`](../apps/web/src/components/organisms/TopHeader/TopHeader.tsx): Muestra botón explícito "Iniciar Sesión" para invitados. Si está autenticado, muestra avatar con halo activo esmeralda y menú desplegable interactivo con nombre, correo, XP y botón rojo "Cerrar Sesión".
    * [`SidebarNav.tsx`](../apps/web/src/components/organisms/SidebarNav/SidebarNav.tsx): Presenta tarjeta de "Modo Invitado" con botón de login, o tarjeta de progreso del usuario autenticado con botón de cerrar sesión.
    * [`App.tsx`](../apps/web/src/App.tsx): Cabecera del IDE adaptada con botón de login y botón de cierre de sesión dinámicos.
    * [`UserProfileView.tsx`](../apps/web/src/components/organisms/UserProfileView/UserProfileView.tsx): Eliminado el valor cableado `Erick KNT` y `480 XP`, conectando los datos reales del perfil autenticado o del estado de invitado.
  * Verificación de build de producción con Vite (`built in 5.50s`) y suite de pruebas pasando al 100%.
* **Control de Versiones:**
  * Commit `5d3b1ff` en la rama `main` y sincronizado en GitHub.

### Entrada 24 — Generación del Grafo de Conocimiento y Visualización Interactiva con Graphify
* **Fecha:** 2026-11-09
* **Objetivo:** Ejecutar la skill `graphify` para mapear de extremo a extremo las dependencias, componentes de Atomic Design, servicios de backend, esquemas y conceptos arquitectónicos de Qurio.
* **Métricas del Grafo:**
  * **Nodos totales:** 430 nodos.
  * **Relaciones/Aristas:** 986 aristas tipadas.
  * **Comunidades identificadas:** 29 comunidades funcionales (Atomic Design UI Library, Interactive Exercise Workspace, Docker Sandbox Infrastructure, Supabase Cloud Authentication, Semantic Evaluation Engine, SQL AST Security Guard, etc.).
  * **Ciclos de importación:** 0 (arquitectura limpia y desacoplada).
  * **Nodos centrales ("God Nodes"):** `cn()`, `react`, `Button`, `Badge()`, `App()`, `evaluate_solution()`, `validate_sql_security()`, `EvaluationStatus`.
* **Artefactos Entregados:**
  * [`graphify-out/graph.html`](../graphify-out/graph.html): Visualizador interactivo autocontenido ejecutable en cualquier navegador sin servidor.
  * [`graphify-out/graph.json`](../graphify-out/graph.json): Grafo estructurado listo para GraphRAG.
  * [`graphify-out/GRAPH_REPORT.md`](../graphify-out/GRAPH_REPORT.md): Informe ejecutivo de comunidades, métricas de cohesión y conexiones del sistema.
* **Control de Versiones:**
  * Commit `576edbb` en la rama `main` y sincronizado en GitHub.

### Entrada 25 — Expansión Integral del Currículum: 3 Rutas y 11 Módulos (18 Ejercicios Semánticos)
* **Fecha:** 2026-11-09
* **Objetivo:** Ampliar el catálogo curricular a 18 ejercicios completos que abarcan los 11 módulos de las 3 rutas formativas, cada uno con didáctica enriquecida estilo SQLBolt (conceptos, sintaxis de referencia, notas de orden de ejecución, checklists de sub-objetivos y tablas de muestra interactivas).
* **Distribución de Retos Implementados:**
  * **Ruta 1: SQL Foundations (8 ejercicios, Módulos 1-4):**
    * M1: Catálogo Básico de Productos (`SELECT nombre_producto, precio`) y Cálculo de Precios con IVA (`ROUND(precio * 1.21, 2) AS precio_con_iva`).
    * M2: Productos Premium (`WHERE precio > 500`) y Rango Medio (`WHERE precio BETWEEN 100 AND 800`).
    * M3: Clientes Españoles Ordenados (`ORDER BY apellido ASC`) y Top 5 Críticos por Stock (`ORDER BY stock ASC LIMIT 5`).
    * M4: Conteo por Categoría (`GROUP BY ... HAVING COUNT(*) > 2`) y Métricas Globales (`COUNT(*)`, `SUM(total)`, `ROUND(AVG(total), 2)`).
  * **Ruta 2: Relational SQL (5 ejercicios, Módulos 5-7):**
    * M5: Pedidos con Identidad del Cliente (`INNER JOIN`) y Gasto Acumulado por Cliente (`INNER JOIN + GROUP BY`).
    * M6: Clientes sin Compras (`LEFT JOIN ... WHERE p.pedido_id IS NULL`) y Productos sin Ventas (`Anti-Join con detalle_pedidos`).
    * M7: Desglose Completo de Líneas de Pedido (Multi-Tabla 5-way JOIN entre pedidos, clientes, detalle_pedidos, productos y categorias).
  * **Ruta 3: Advanced Queries (5 ejercicios, Módulos 8-11):**
    * M8: Productos sobre el Promedio de Precio (Subconsulta escalar `WHERE precio > (SELECT AVG(precio)...)`).
    * M9: Segmentación de Pedidos por Monto (`CASE WHEN total >= 1000 ... WHEN total >= 300 ... ELSE ... END`).
    * M10: Facturación por Categoría mediante CTE (`WITH ventas_por_categoria AS (...) SELECT ...`).
    * M11: Ranking Global de Precios (`ROW_NUMBER() OVER (ORDER BY precio DESC)`) y Ranking Relativo por Categoría (`DENSE_RANK() OVER (PARTITION BY categoria_id ORDER BY precio DESC)`).
* **Validaciones Técnicas:**
  * **Sandbox PostgreSQL (Docker):** Las 18 consultas solución probadas directamente contra `ecommerce_sandbox` (`18 PASSED / 0 FAILED`).
  * **API FastAPI:** Suite Pytest (26/26 pruebas pasando en 0.14s). Endpoint `GET /api/v1/exercises` sirviendo los 18 retos en orden.
  * **Frontend React / TypeScript:** Compilación estricta y empaquetado de producción con Vite (`built in 5.72s`, 0 errores).
* **Control de Versiones:**
  * Rama `feat/curriculum-expansion-3-tracks` mergeada a `main` y sincronizada en GitHub.

---

### Entrada 26 — Fase 9: Hardening de Seguridad, Análisis AST con SQLGlot y Autoridad Central de Progreso
* **Fecha:** 2026-11-09
* **Rama:** `security/phase-9-hardening` (aislada de `main`, lista para revisión).
* **Objetivo:** Implementar el plan de remediación integral de seguridad derivado de la auditoría técnica (`SECURITY_AUDIT.md`), cubriendo validación sintáctica mediante AST, soporte controlado de consultas avanzadas (`WITH RECURSIVE`), autenticación asimétrica ES256 (JWKS), Rate Limiting desacoplado y arquitectura de progreso certificado en el backend.
* **Componentes Implementados y Modificados:**
  * **SQL Runner & AST con SQLGlot ([`apps/api/app/modules/runner/security.py`](../apps/api/app/modules/runner/security.py)):**
    * Sustitución de regex por análisis sintáctico formal del AST (`sqlglot.parse` con dialecto `postgres`).
    * Allowlist estricta de raíces de lectura (`exp.Query`, `exp.Subquery`).
    * Denylist profunda en todo el árbol (`walk()`) para neutralizar mutaciones DDL/DML camufladas dentro de CTEs o subconsultas.
    * Bloqueo de funciones peligrosas del sistema (`pg_sleep`, `pg_terminate_backend`, `dblink`, `pg_read_file`, etc.) y tablas internas de credenciales (`pg_shadow`, `pg_authid`).
    * Soporte seguro para `WITH RECURSIVE` delegando la contención de recursiones infinitas al motor PostgreSQL (`statement_timeout = 2000ms`, `lock_timeout = 1000ms`).
    * Cláusula `LIMIT` forzada y manipulada de forma nativa en el AST (`enforce_row_limit`).
  * **Autenticación Asimétrica ES256 ([`apps/api/app/core/auth.py`](../apps/api/app/core/auth.py)):**
    * Verificación contra el endpoint JWKS público de Supabase (`/.well-known/jwks.json`) con rotación automática de claves y caché en memoria.
    * Validación estricta de claims (`aud = authenticated`, `iss`, `sub`, expiración).
    * Modo invitado con fallback desacoplado que no bloquea la práctica local pero impide la persistencia no autorizada.
  * **Rate Limiting y Guardia de Concurrencia ([`apps/api/app/core/rate_limit.py`](../apps/api/app/core/rate_limit.py)):**
    * Límite diferenciado: 20 req/min por IP para invitados, 120 req/min por UID para autenticados.
    * Semáforo de concurrencia (`asyncio.Semaphore(10)`) para blindar el pool `asyncpg` ante avalanchas.
  * **Cabeceras de Seguridad ([`apps/api/app/main.py`](../apps/api/app/main.py)):**
    * Middleware con `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` y `Permissions-Policy`.
  * **Infraestructura Sandbox ([`docker-compose.yml`](../docker-compose.yml) y [`database/sandbox/init.sql`](../database/sandbox/init.sql)):**
    * Vinculación de PostgreSQL a `127.0.0.1:5433:5432` impidiendo exposición innecesaria a interfaces de red externas.
    * `lock_timeout = '1000ms'` y `temp_file_limit = '32MB'` sobre el rol `readonly_student`.

---

### Entrada 27 (Reconciliación Cronológica: Cierre de Fase 9) — Hardening de Seguridad y Ajustes Finales (v5.0)
> [!NOTE]
> **Nota de Trazabilidad Histórica:** Esta entrada fue numerada como 27 en el historial de trabajo preliminar, pero cronológicamente antecede a la Entrada 20 (Expansión Curricular) y Entrada 22 (Blueprint v1.2). Se conserva íntegra sin reescribir para preservar la veracidad del historial.
* **Fecha:** 2026-11-09
* **Rama:** `security/phase-9-hardening` (aislada de `main`, protegida sin despliegue automático).
* **Objetivo:** Ejecutar los dos ajustes finales requeridos para cerrar formalmente la Fase 9:
  1. Revocación explícita de `SELECT` por columna en `public.exercise_attempts` para `PUBLIC` y `anon`.
  2. Conservación del índice condicional único parcial `idx_single_awarded_passed_attempt` durante el rollback como salvaguarda estructural independiente.
* **Refactorizaciones Entregadas:**
  * **Script DDL Supabase v5.0 ([`database/supabase/03_security_hardening.sql`](../database/supabase/03_security_hardening.sql)):**
    * Validación anti-NULL explícita en cada parámetro de `record_verified_attempt()`.
    * Eliminación definitiva del mínimo artificial de 10 XP; cálculo autoritativo proporcional (0, 5, 10, 20, 100 XP) y validación de `e.xp_reward`.
    * Sustitución de `search_path = public, pg_temp` por `SET search_path = ''` para neutralizar secuestro de esquemas.
    * Calificación explícita de esquemas en todos los objetos de aplicación (`public.*`, `pg_catalog.*`).
    * Revocación explícita de `SELECT` en las 10 columnas de `public.exercise_attempts` para `PUBLIC` y `anon`.
    * Revocación explícita de `INSERT` y `UPDATE` en las 10 columnas de `exercise_attempts` y sobre `xp/level` en `user_profiles`.
    * Propietario asignado a `postgres`, revocación explícita de `EXECUTE` a `PUBLIC`, `anon`, `authenticated`, y concesión exclusiva a `service_role`.
    * Bloqueo físico `SELECT ... FOR UPDATE` sobre `public.user_profiles` e índice condicional único `idx_single_awarded_passed_attempt`.
    * Preservación de la consistencia auditada de `public.user_progress` en intentos fallidos (`FAILED`, `ERROR`).
    * Consulta diagnóstica de conciliación multi-fuente de XP sin alteración automática de datos.
  * **Script de Reversión Seguro v3.0 ([`database/supabase/rollback_security_hardening.sql`](../database/supabase/rollback_security_hardening.sql)):**
    * Conservación del índice único parcial `idx_single_awarded_passed_attempt` (eliminado el `DROP INDEX`).
    * Mantiene blindados `xp`, `level` e inserciones en `exercise_attempts` para clientes incluso tras revertir la RPC.
    * Procedimiento de contingencia operacional documentado.
  * **Script de Diagnóstico de Privilegios v3.0 ([`database/supabase/diagnose_privileges.sql`](../database/supabase/diagnose_privileges.sql)):**
    * Inspección de ACL mediante `aclexplode` demostrando que `PUBLIC` (grantee 0) no tiene acceso a la RPC.
    * Comprobación de `SELECT` por columna distinguiendo entre permisos de tabla y de columna para `PUBLIC`, `anon` y `authenticated`.
    * Consulta no destructiva de conciliación multi-fuente de XP.
  * **Suite Automatizada de Migración Supabase ([`apps/api/tests/test_supabase_migration.py`](../apps/api/tests/test_supabase_migration.py)):**
    * 9 pruebas integrales en Docker con roles, RLS y esquemas reales:
      1. Matriz de privilegios efectivos CLS a nivel de tabla y columna (`PUBLIC` y `anon` sin `SELECT`).
      2. Rechazo explícito de parámetros nulos.
      3. Rechazo de XP desbordado.
      4. Cálculo autoritativo de XP proporcional en 0, 5, 10, 20 y 100 XP con 0 a 3 pistas.
      5. Concurrencia en conexiones físicas independientes sin race conditions.
      6. Concurrencia en diferentes ejercicios sin lost updates.
      7. Consistencia de `user_progress` en intentos `FAILED` y `ERROR`.
      8. Regla canónica de primer aprobado con 0 XP.
      9. Auditoría de rollback comprobando supervivencia del índice parcial, rechazo de duplicados con XP positivo, aceptación de reintentos con 0 XP y persistencia del blindaje en clientes.
* **Resultados de Validación:**
  * **Suite Completa Pytest:** **64/64 pruebas pasando en 3.79s** (100% éxito).
  * **Currículo Verificado:** Las 18 consultas del currículo oficial evaluadas y aprobadas (`18/18 PASSED`).
  * **Frontend Vite Build:** Empaquetado de producción TypeScript verificado en 5.84s con 0 errores.
* **Control de Versiones y Despliegue en Producción:**
  * Migración `03_security_hardening.sql` autorizada y aplicada exitosamente en Supabase Cloud por el usuario.
  * Verificación en vivo comprobada: llamadas de clientes anónimos bloqueadas con `42501` y backend certificado con `service_role`.
  * Rama `security/phase-9-hardening` fusionada a `main` y sincronizada en GitHub.

---

### [2026-11-09] — Entrada 20: Fase 10 — Expansión Curricular Integral a 50 Retos (Rutas 1, 2 y 3)
* **Rama:** `feat/curriculum-expansion-50-exercises`.
* **Fundamentación Formal & Anti-AI Slop:**
  * Redacción y publicación de la especificación pedagógica integral en [`docs/CURRICULUM_SPEC.md`](CURRICULUM_SPEC.md).
  * Todos los 50 retos sustentados en el estándar **ISO/IEC 9075:2016 (SQL Core)**, la documentación oficial de **PostgreSQL 16** y la **Taxonomía de Bloom**.
  * Cada reto cuenta con `concept` (resumen, sintaxis formal, puntos clave y nota de orden lógico de procesamiento), `objectives` (lista de comprobación interactiva), `hints` (1 a 3 pistas progresivas con penalización porcentual decreciente) y `sample_tables` (10 tablas pedagógicas compartidas).
* **Distribución Piramidal Entregada:**
  1. **Ruta 1 — SQL Foundations (22 Retos — 44%):**
     * Módulo 1: SELECT & Proyecciones de Datos (4 retos: proyecciones atómicas, cálculos con IVA, concatenación `||`, `DISTINCT`).
     * Módulo 2: Filtrado con WHERE y Operadores Lógicos (6 retos: `>`, `BETWEEN`, `LIKE`, `IN`, `OR`, `AND + <>`).
     * Módulo 3: Ordenamiento y Paginación (4 retos: `ORDER BY ASC/DESC`, `LIMIT`, multi-criterio, `OFFSET`).
     * Módulo 4: Agregación y Agrupamiento (8 retos: `COUNT(*)`, métricas ejecutivas, `MIN/MAX`, distribución geográfica, `SUM(stock)`, `HAVING SUM`, `HAVING AVG`, embudo de estados).
  2. **Ruta 2 — Relational SQL & Joins (18 Retos — 36%):**
     * Módulo 5: Uniones Fundamentales (INNER JOIN) (5 retos: pedidos-clientes, gasto acumulado, catálogo con categorías, productos-proveedores, facturación con pagos).
     * Módulo 6: Detección de Ausencias (LEFT JOIN & NULL) (5 retos: clientes inactivos, stock sin ventas, facturas sin cobro, ausencias en almacén central, censo con `COUNT(col)`).
     * Módulo 7: Consultas Multi-Tabla en Cascada (4 retos: desglose pentagonal, ventas territoriales por categoría, conciliación pedidos-facturas-pagos, trazabilidad física en almacenes).
     * Módulo 8: Operaciones de Conjunto y Joins Especiales (4 retos: censo unificado con `UNION`, mercados desabastecidos con `EXCEPT`, matriz de distribución con `CROSS JOIN`, pares alternativos con `SELF JOIN`).
  3. **Ruta 3 — Advanced Queries & Analytics (10 Retos — 20%):**
     * Módulo 9: Subconsultas Analíticas (3 retos: promedio escalar, clientes VIP con `IN`, comprobación de existencia con `EXISTS`).
     * Módulo 10: Expresiones Condicionales (CASE WHEN) (2 retos: segmentación de pedidos, pivoteo condicional con `SUM(CASE ...)`).
     * Módulo 11: Common Table Expressions (CTEs con WITH) (2 retos: facturación modular por categoría, pipeline encadenado de 2 pasos).
     * Módulo 12: Funciones de Ventana Analíticas (Window Functions) (3 retos: ranking absoluto con `ROW_NUMBER`, ranking relativo particionado con `DENSE_RANK`, análisis cronológico con `LAG`).
* **Sincronización de Componentes y Código:**
  * **Backend ([`apps/api/app/modules/curriculum/seed_data.py`](../apps/api/app/modules/curriculum/seed_data.py)):** Catálogo completo de 50 ejercicios tipados en Pydantic con 10 tablas de muestra y 112 pistas.
  * **Base de Datos ([`database/supabase/02_seed_curriculum.sql`](../database/supabase/02_seed_curriculum.sql)):** DDL de inserción de 3 rutas, 12 módulos, 50 ejercicios y 112 pistas.
  * **Frontend ([`apps/web/src/lib/api.ts`](../apps/web/src/lib/api.ts)):** Soporte offline completo con las 10 tablas de muestra, 50 ejercicios en `FALLBACK_EXERCISES` y contadores de módulos en `FALLBACK_TRACKS`.
* **Garantía de Calidad y Resultados de Verificación:**
  * **Ejecución en Sandbox Docker:** 50/50 consultas ejecutadas contra PostgreSQL Sandbox en el puerto 5433 arrojando cardinalidades no degeneradas ($>0$ filas).
  * **Validación AST de Seguridad:** 50/50 consultas validadas contra `validate_sql_security` sin falsos positivos.
  * **Suite Pytest Completa:** **64/64 pruebas pasando en 3.47s** (100% éxito).
  * **Compilación Frontend Vite:** **0 errores TypeScript** (`tsc && vite build` completado exitosamente).
  * **Grafo de Conocimiento (Graphify):** Actualizado conforme a la regla del proyecto (`python -m graphify update .`), indexando **1,540 nodos, 2,365 aristas y 93 comunidades**.

---

### [2026-11-10] — Entrada 22: Revisión Final de Consistencia Técnica Documental (Blueprint v1.2 y Plan de Fase 10 v1.2)
* **Rama:** `docs/product-business-blueprint-v1`.
* **Objetivo:** Actualizar `docs/product/QURIO_PRODUCT_BUSINESS_BLUEPRINT.md` y `docs/roadmap/PHASE_10_STABILIZATION_PLAN.md` a la **versión 1.2**, cerrando las 4 precisiones técnicas de la revisión documental (C-03 fuente autoritativa y skeleton de carga, D-05 recuperación ante interrupciones e idempotencia en migración de invitados, C-01 fuente maestra única de currículo y paridad en 7 atributos, trazabilidad de diffs completos y matriz de pruebas). Tarea 100% documental sin cambios en código ni infraestructura.
* **Artefactos Documentales Actualizados:**
  1. [`docs/product/QURIO_PRODUCT_BUSINESS_BLUEPRINT.md`](product/QURIO_PRODUCT_BUSINESS_BLUEPRINT.md) (**Versión `1.2`**).
  2. [`docs/roadmap/PHASE_10_STABILIZATION_PLAN.md`](roadmap/PHASE_10_STABILIZATION_PLAN.md) (**Versión `1.2`**).
* **Estado de Código e Infraestructura:** **Cero modificaciones en código, SQL, migraciones ni infraestructura. No se ha iniciado la implementación de PR-10.1.**

---

### [2026-11-10] — Entrada 23: Auditoría del Estado Operativo y Definición de la Nueva Línea Base (`QURIO-OPERATIONAL-BASELINE-01`)
* **Rama:** `docs/operational-baseline-v1` (ramificada desde `main` / `add8b6d` tras sincronizar documentación v1.2).
* **Objetivo:** Ejecutar una auditoría técnica y forense integral del repositorio Qurio para contrastar afirmaciones documentales contra el estado real del código, evaluar el flujo de 21 pasos de aceptación del estudiante y establecer una nueva línea base operativa orientada estrictamente al éxito del primer grupo piloto.
* **Resultados de la Auditoría Forense:**
  * **Verificación de Git:** Rama `main` en commit `add8b6d`. Las 17 ramas de características históricas están 100% fusionadas a `main`. `origin/main` sincronizado.
  * **Verificación de Currículo (50 Retos):** Paridad comprobada 1:1 en los 7 atributos entre `seed_data.py`, `02_seed_curriculum.sql` y `api.ts`. Se detectó que la variable se llama `SEED_EXERCISES` (no `EXERCISES_SEED`) y que `TRACKS_SEED`/`MODULES_SEED` no existen en backend.
  * **Verificación de Seguridad (Brecha C-01, P0):** Se confirmó que `solution_query` está expuesta en 50 ocurrencias en el bundle JS compilado (`dist/assets/index-*.js`), en `FALLBACK_EXERCISES`, en respuestas de la API (`GET /exercises`) y en PostgREST (`SELECT * FROM exercises`).
  * **Verificación de Persistencia (Brecha C-02, P1):** Confirmada la doble escritura en el frontend (`persistence.ts`) que es rechazada con `42501` y silenciada en consola, bloqueando la edición de perfil.
  * **Verificación de Progreso (Brecha C-03, P1):** Confirmado que `App.tsx` asigna el total global a todas las rutas simultáneamente y suma `+1` a todas al resolver cualquier reto.
  * **Verificación de Esquema (Brecha C-04, P2):** Confirmada la discrepancia `pagos` vs `metodos_pago`, conteos de filas ficticios en `api.ts` y que `ExerciseSpecPanel` solo muestra 4 de las 10 tablas del sandbox.
  * **Verificación de Navegación (Brecha C-05, P1):** Confirmada la ausencia de React Router: estado en memoria con `useState`, sin URLs para retos (`/exercises/:id`) y pérdida de vista en recarga (`F5`).
  * **Verificación de Infraestructura y Pruebas:** Docker Sandbox apagado conforme a solicitud previa; suite de 64 pruebas en FastAPI bloqueada si Docker no corre debido al fixture global en `conftest.py`; frontend sin test runner configurado (`package.json`).
* **Artefactos Entregados:**
  1. [`docs/audits/QURIO_OPERATIONAL_AUDIT.md`](audits/QURIO_OPERATIONAL_AUDIT.md) (**Informe Forense de Auditoría v1.0**).
  2. [`docs/roadmap/QURIO_OPERATIONAL_BASELINE.md`](roadmap/QURIO_OPERATIONAL_BASELINE.md) (**Nueva Línea Base Operativa v1.0**).
* **Estado de Código e Infraestructura:** **Cero modificaciones en código de aplicación (`apps/web`, `apps/api`), cero cambios en esquemas SQL (`database/`), cero cambios en Supabase Cloud. No se inició `PR-10.1`.**


### [2026-11-10] — Entrada 24: Cierre de Auditoría Operativa, Validación Ejecutable y Consolidación de la Línea Base (`QURIO-OPERATIONAL-BASELINE-02`)
* **Rama:** `feat/phase-10-stabilization` (ramificada desde `docs/operational-baseline-v1`).
* **Objetivo:** Ejecutar la resolución integral de las 5 brechas prioritarias de la auditoría operativa (`C-01` a `C-05`) organizadas en 4 bloques funcionales coherentes, validar mediante pruebas automatizadas locales en backend y frontend, verificar el empaquetado de producción y consolidar la nueva línea base técnica para el grupo piloto.
* **Entregables por Bloque Funcional:**
  1. **Bloque A — Seguridad Curricular (`C-01`):**
     * **Backend:** Implementación de `ExercisePublicDTO` en `seed_data.py` (omitiendo `solution_query`) y método `to_public_dto()`. `ExerciseRepository` expone `list_public()` y `get_public_by_id()` retornando DTOs públicos, mientras que `get_internal_for_evaluation()` reserva el acceso a `solution_query` exclusivamente para el evaluador interno.
     * **Frontend:** Eliminación de `solution_query` en la interfaz `Exercise` (`types/index.ts`) y purga completa de las 50 soluciones en `FALLBACK_EXERCISES` de `api.ts`.
     * **Verificación:** `npm run build` genera un bundle en `dist/assets/*.js` con **cero apariciones** de `solution_query`. Pruebas en FastAPI (`test_public_exercises_never_expose_solution_query`) certifican que ni el catálogo ni el detalle exponen soluciones.
  2. **Bloque B — Persistencia y Experiencia de Usuario Autenticado e Invitado (`C-02` + `D-05`):**
     * **Frontend (`persistence.ts`):** Eliminación total de llamadas directas a `.from('exercise_attempts').insert`, `.from('user_profiles').update({ xp, level })` y `.from('user_daily_activity').update`.
     * **Restricción de Perfil:** `persistence.updateProfile` restringido estrictamente a campos visuales (`display_name`, `avatar_url`, `username`), impidiendo errores `42501`.
     * **Límite de Prueba de Invitado:** En backend (`router.py`), usuarios sin sesión (`user.is_guest`) son rechazados con HTTP 401 `REGISTRATION_REQUIRED_AFTER_TRIAL` si intentan evaluar retos fuera de los 3 de prueba del M01.
     * **Almacén Temporal de Invitados (`qurio_guest_progress_v1`):** Protocolo de migración idempotente (`syncGuestProgress`) con recuperación de bloqueos stale en `syncing` (>30s) y descarte de duplicados ya existentes en la nube.
     * **Aislamiento de Progreso:** `getCompletedExerciseIds` para usuarios autenticados lee exclusivamente de Supabase Cloud, sin mezclar datos de `localStorage`.
  3. **Bloque C — Integridad del Currículo y Progreso (`C-03` + `C-04`):**
     * **Funciones Puras (`progress.ts`):** Implementación de `computeOfficialTracksProgress` (calcula avance por ruta cruzando módulos con `authoritativeCompletedIds`) y `computeGuestTrialTracksProgress` (aislado para prueba).
     * **Tratamiento de `isLoading`:** Cuando `isLoading` es true, devuelve `completed_exercises: null`, `progress_percent: null` e `is_progress_loading: true`, renderizando un badge pulsante y skeleton shimmer en `TrackCard.tsx` para evitar parpadeos en 0%.
     * **Aislamiento de Rutas:** Se erradicó el bug que sumaba progreso a todas las rutas. Completar retos en Ruta 1 solo incrementa Ruta 1.
     * **Esquema Relacional Canónico:** `ExerciseSpecPanel.tsx` actualizado para mostrar las **10 tablas completas** del sandbox relacional. `ECOMMERCE_TABLES_SCHEMA` (`api.ts`) y `README.md` alineados con los conteos reales de filas de `ecommerce_seed.sql` y tabla `pagos` con columna `metodo_pago`. `docs/CURRICULUM_SPEC.md` alineado en reto #27.
  4. **Bloque D — Navegación y Autenticación (`C-05`):**
     * **Enrutamiento Web Real con History API:** URLs navegables y limpias (`/`, `/tracks`, `/tracks/:slug`, `/exercises/:id`, `/playground`, `/achievements`, `/profile`, `/auth/confirm`, `/reset-password`).
     * **Preservación en F5:** Recargar el navegador dentro de un reto conserva el ejercicio activo y el estado del IDE mediante deep linking y sincronización con `exercises`.
     * **Soporte de Navegación:** Botones Atrás y Adelante sincronizados con listener `popstate`.
     * **Detección Auth Segura:** Detección de parámetros PKCE `code`, `token_hash`, `type=recovery` y `type=signup` en search y hash, con limpieza de URL mediante `replaceState`.
* **Resultados de la Validación Automatizada:**
  * **Backend Pytest:** **69/69 pruebas pasando en 44.20s** (100% éxito), incluyendo 13 pruebas de integración, 3 pruebas unitarias de consistencia de esquemas (`test_schema_consistency.py`) y 53 pruebas de seguridad/migración/evaluador. Conexión de pool desacoplada con timeout de 3.0s.
  * **Frontend Vitest:** **8/8 pruebas pasando en 848ms** en `apps/web` (`progress.test.ts` y `persistence.test.ts`), verificando no-inflación por `is_completed`, estados `isLoading`, aislamiento entre rutas, recuperación ante interrupciones de 30s e idempotencia de migración.
  * **Frontend Build:** Empaquetado de producción `tsc && vite build` completado en 5.47s con **0 errores TypeScript** y **0 fugas** de `solution_query`.
  * **Infraestructura:** Contenedores de prueba de Docker apagados limpiamente (`docker compose down`).
* **Estado de la Línea Base:** La línea base operativa de Qurio queda **100% estabilizada, verificada y lista para la apertura del grupo piloto de estudiantes**.

---

### [2026-11-10] — Entrada 25: Revisión Correctiva, Certificación Técnica y Cierre Definitivo de Fase 10 (`QURIO-PHASE-10-CORRECTIVE-VALIDATION-01`)
* **Rama:** `feat/phase-10-stabilization`
* **Objetivo:** Ejecutar una revisión correctiva integral, certificación técnica y cierre definitivo de la Fase 10 actuando como equipo multidisciplinario senior (Arquitectura, Backend/Seguridad, Frontend/UX, PostgreSQL/Supabase, QA Automation/E2E y DevOps).
* **Entregables y Remediaciones Ejecutadas:**
  1. **Rendimiento y Code Splitting (Bloque 10):**
     * Configuración de `manualChunks` en Vite (`apps/web/vite.config.ts`) separando `vendor-monaco`, `vendor-supabase`, `vendor-react` y `vendor-lucide`.
     * Carga diferida (`React.lazy()` y `<Suspense>`) de vistas secundarias (`SqlPlaygroundView`, `AchievementsView`, `UserProfileView`, `NotFoundView`, `AuthConfirmView`, `ResetPasswordView`).
     * **Resultado cuantitativo:** Reducción del bundle principal de 689.56 kB a **247.68 kB** (disminución del **64.1%**), eliminando permanentemente la advertencia de Rollup >500 kB con 0 errores TypeScript.
  2. **Preservación del Borrador del Editor (C-05 Refinado):**
     * Implementación de `persistence.saveExerciseDraft`, `persistence.getExerciseDraft` y `persistence.clearExerciseDraft`.
     * Preservación del código SQL no enviado tecleado por el estudiante ante recargas (`F5`) y navegación de deep links.
     * Limpieza automática del borrador al resolver el reto con éxito (`PASSED`) o al pulsar "Restablecer".
     * Blindaje comprobado: la clave `qurio_draft_sql_${id}` contiene estrictamente texto SQL sin tokens ni credenciales.
  3. **Corrección de Migración de Invitados y Respuesta HTTP Perdida (D-05):**
     * Corrección del defecto de persistencia en `syncGuestProgress`: guardado local obligatorio al detectar aciertos previos en la nube antes de ejecutar `continue`.
     * Implementación de mutex de concurrencia (`isSyncInProgress`) para neutralizar invocaciones solapadas simultáneas.
     * Certificación automatizada del Escenario 6 y 8 de D-05 (respuesta HTTP perdida / reconexión): al detectar el reto en la nube, se marca `'synced'` y se purga el almacenamiento local sin invocar a la API ni duplicar XP.
  4. **Desacoplamiento Arquitectónico de Pruebas (Bloque E):**
     * Refactorización de `apps/api/tests/conftest.py`: eliminación de `autouse=True` en `init_sandbox_pool` e incorporación del fixture explícito `sandbox_db` requerido por `client`.
     * Las pruebas de integración fallan con mensaje descriptivo de infraestructura si Docker no está activo.
     * Las 40 pruebas unitarias corren de forma 100% offline sin levantar sockets ni depender de Docker.
  5. **Ampliación de Pruebas Automatizadas:**
     * **Backend (Pytest):** **69/69 pruebas pasando al 100% en 44.39s** con Docker activo.
     * **Frontend (Vitest):** Suite ampliada de 8 a **17 pruebas pasando al 100% en 919ms** distribuidas en `progress.test.ts`, `persistence.test.ts` y `routing.test.ts`.
  6. **Validación Funcional en Vivo con Docker:**
     * Contenedor `qurio-api` reconstruido y verificado.
     * `curl` a `/api/v1/exercises` y `/api/v1/exercises/{id}` confirma **0 `solution_query`** en respuestas HTTP.
     * Límite de prueba de invitados verificado: Retos 1-3 aprobados; Reto 4 rechazado con HTTP 401 `REGISTRATION_REQUIRED_AFTER_TRIAL`.
  7. **Higiene Documental y Enlaces Relativos:**
     * Sustitución de **145 enlaces locales absolutos `file:///c:...`** por rutas relativas portables en todos los documentos Markdown del proyecto.
* **Artefacto Entregado:** [`docs/audits/QURIO_PHASE_10_CERTIFICATION_FINAL.md`](audits/QURIO_PHASE_10_CERTIFICATION_FINAL.md) (Informe Final de Certificación de Fase 10).
* **Control de Versiones:** Rama `feat/phase-10-stabilization` lista para revisión ejecutiva. Docker apagado (`docker compose down`). Zero push a origin, zero merge a main.

---

### [2026-11-10] — Entrada 26: Conciliación Final de Seguridad, XP de Invitados y Autorizaciones (`QURIO-PHASE-10-FINAL-RECONCILIATION`)
* **Rama:** `feat/phase-10-stabilization`
* **Objetivo:** Realizar la conciliación final del informe de certificación de Fase 10, aclarando con evidencia forense el uso de Supabase Cloud, garantizando la política de XP para invitados (D-05), delimitando la certificación de C-01 y formalizando la trazabilidad Git.
* **Actividades y Resoluciones Técnicas:**
  1. **Aclaración Obligatoria sobre Supabase Cloud (Auditoría Forense):**
     * Se auditó el historial íntegro de llamadas HTTP emitidas durante las pruebas.
     * **Resultado definitivo:** Se certifica que el proyecto en la nube (`bfvgqxfzftumwrleacof`) **no sufrió escrituras, modificaciones ni inserciones de prueba** (0 registros afectados, 0 XP otorgado).
     * Los únicos intentos de escritura ejecutados contra la nube fueron bloqueados por RLS y revocación de funciones (códigos 401 y 400).
     * Las pruebas automatizadas de RPC y migración (`test_supabase_migration.py`, 16 tests) se ejecutaron **estrictamente contra el PostgreSQL Sandbox local en Docker (puerto 5433)**.
     * La sección 6 del informe de certificación fue corregida para transparentar que describe la arquitectura funcional validada en local y mocks, sin escrituras en Cloud de producción.
  2. **Corrección de XP y Progreso de Invitados (Decisión D-05):**
     * En `apps/api/app/modules/runner/router.py`, se corrigió la respuesta para invitados forzando taxativamente `evaluation.xp_awarded = 0` y mensaje educativo para registrarse al superar un reto.
     * Un invitado no puede alterar XP oficial, nivel oficial ni estadísticas en la base de datos de producción.
     * El progreso de invitado permanece en `qurio_guest_progress_v1` en `localStorage` exclusivamente como buffer transitorio para su canje posterior.
     * La migración posterior a una cuenta es idempotente y no duplica XP (`cloudPassedSet` en frontend y `already_passed` en RPC).
     * Suite de integración ampliada a **70 pruebas en backend**, validando con éxito tanto `test_submit_exercise_success_guest` (`xp_awarded == 0`) como `test_submit_exercise_success_authenticated` (`xp_awarded == 30`).
  3. **Delimitación de la Certificación de C-01:**
     * **Nivel 1 (Código):** 100% certificado. `ExercisePublicDTO`, DTOs en repositorio/router, interfaz TypeScript y 0 coincidencias en bundle JS (247.68 kB).
     * **Nivel 2 (PostgreSQL Local):** 100% certificado en Docker (puerto 5433). Script `03_security_hardening.sql` probado con roles `anon`, `authenticated` (bloqueados en `solution_query`) y `service_role` (autorizado).
     * **Nivel 3 (Supabase Cloud Producción):** Declarado con total transparencia. No se ejecutó en caliente en el dashboard de producción; queda documentado para aplicación manual por parte del propietario.
  4. **Trazabilidad y Contención Git:**
     * Rama de trabajo: `feat/phase-10-stabilization`.
     * Cero modificaciones en `main`, cero push a `origin`, cero despliegue público.
* **Documentación Actualizada:** [`docs/audits/QURIO_PHASE_10_CERTIFICATION_FINAL.md`](audits/QURIO_PHASE_10_CERTIFICATION_FINAL.md) y [`docs/BITACORA.md`](BITACORA.md).
* **Decisiones Preservadas:** `D-01` a `D-07` permanecen 100% intactas.

---

## 4. Estado de la Integración con Supabase Cloud

* El usuario confirmó la ejecución exitosa de los scripts [`database/supabase/01_schema.sql`](../database/supabase/01_schema.sql), [`database/supabase/02_seed_curriculum.sql`](../database/supabase/02_seed_curriculum.sql) y [`database/supabase/03_security_hardening.sql`](../database/supabase/03_security_hardening.sql) en el panel de Supabase Cloud.
* **Verificación en Vivo Confirmada:**
  * La RPC protegida `record_verified_attempt` está activa en la nube con `SET search_path = ''` y validaciones anti-NULL.
  * Invocaciones autorizadas mediante `service_role` (backend) responden correctamente.
  * Invocaciones no autorizadas mediante `anon` (cliente público) son rechazadas por PostgreSQL con código de error `42501: permission denied for function record_verified_attempt`.
* Las credenciales se encuentran configuradas de forma segura: `SUPABASE_SERVICE_ROLE_KEY` reside exclusivamente en `apps/api/.env`, mientras que `apps/web/.env` opera únicamente con `VITE_SUPABASE_ANON_KEY`.

---

### Entrada 27: Fase 11 — Preparación y Validación Controlada del Piloto

* **Fecha:** 10 de Noviembre de 2026
* **Rama de Trabajo Autorizada:** `feat/phase-11-pilot-readiness` (creada a partir de `feat/phase-10-stabilization` en commit `bba65c2`).
* **Objetivo:** Ejecutar la preparación y validación técnica integral previa al despliegue del piloto controlado con estudiantes reales, cubriendo auditoría de código, auditoría de seguridad perimetral de Supabase Cloud en modo solo lectura, remediación de vulnerabilidades y pruebas E2E en Google Chrome real.
* **Actividades y Logros Clave:**
  1. **Auditoría Técnica y Remediación de Vulnerabilidades:**
     * Se auditó la cadena de suministro de dependencias de frontend: `npm audit` detectó una vulnerabilidad crítica en `dompurify <=3.4.16` (CVE de Cross-Site Scripting y manipulación de anidamientos).
     * Se aplicó la remediación mediante override en `apps/web/package.json` fijando `dompurify: "^3.4.17"`.
     * Se verificó con `npm audit --registry=https://registry.npmjs.org`: **0 vulnerabilidades encontradas** sobre 175 paquetes.
     * En backend, las dependencias en `apps/api/requirements.txt` (FastAPI 0.162, Starlette 1.10, Pydantic 2.14, asyncpg 0.32, sqlglot 30.30, PyJWT 2.15, cryptography 50.0) fueron validadas y certificadas libres de vulnerabilidades.
  2. **Auditoría de Solo Lectura de Supabase Cloud (`bfvgqxfzftumwrleacof`):**
     * Se comprobó de forma no invasiva la API REST pública de Cloud utilizando la clave `anon`:
       * La RPC `record_verified_attempt` está debidamente bloqueada para llamadas directas anónimas (`HTTP 401: 42501 permission denied for function`).
       * La tabla `exercise_attempts` rechaza lecturas anónimas (`HTTP 401: permission denied for table`).
       * **Hallazgo Alto (H-01):** La tabla `exercises` en Supabase Cloud aún expone la columna `solution_query` a consultas anónimas directas (`HTTP 200`), dado que el script `03_security_hardening.sql` no ha sido ejecutado por el propietario en el panel en la nube.
       * Se generó la guía detallada de aplicación en [`docs/audits/QURIO_PHASE_11_SECURITY_REVIEW.md`](audits/QURIO_PHASE_11_SECURITY_REVIEW.md) para que el propietario aplique el script en el SQL Editor de Supabase antes del ingreso de estudiantes.
  3. **Suite Completa de Pruebas E2E en Navegador Real (Google Chrome):**
     * Se implementó el banco de pruebas automatizado con Playwright (`apps/web/e2e/pilot_e2e_suite.mjs`) e infraestructura de servidor SPA local (`apps/web/e2e/spa_server.mjs`).
     * Se levantó la pila completa (FastAPI en 8000, PostgreSQL Sandbox en 5433, SPA en 5173).
     * Se ejecutaron 19 pruebas de integración en Google Chrome real cubriendo:
       * Carga de Dashboard y metatítulos dinámicos (`T01`, `T01.1`).
       * Navegación y deep links (`T02`, `T03`, `T03.1`).
       * Preservación de borradores SQL ante recargas (F5) con purga tras éxito (`T04`, `T06.1`).
       * Evaluación semántica con fallo pedagógico y comparativa de diff (`T05`).
       * Evaluación correcta en modo invitado con registro local y 0 XP oficial (`T06`).
       * Enforce de límite de cuota trial (HTTP 401 en 4º reto para invitados) (`T07`).
       * Formularios de registro y recuperación de contraseña sin alerts nativos (`T08`, `T08.1`, `T09`).
       * Consola interactiva de SQL Playground (`T10`, `T10.1`).
       * Página 404 temática SQL (`T11`, `T11.1`).
       * Perfil de usuario autenticado (`T12`).
       * Resiliencia ante caídas de red y errores 500 (`T13`).
     * **Resultado E2E:** **19 de 19 pruebas pasadas al 100%**.
  4. **Corrección de UX en Navegación React (`App.tsx` & `AuthModal.tsx`):**
     * Se corrigió la condición de enrutamiento en `App.tsx` para evitar que las actualizaciones del array de ejercicios en memoria reinicien el estado `executionStatus` a `'IDLE'` al resolver un reto.
     * Se añadió un hook `useEffect` en `AuthModal.tsx` para garantizar que cada apertura del modal inicie de forma limpia en el modo solicitado (`signin` por defecto) y restablezca cualquier mensaje transitorio.
  5. **Baterías Automatizadas Consolidadas:**
     * Backend Pytest: **70/70 pruebas pasadas** (44.63s).
     * Frontend Vitest: **17/17 pruebas pasadas** (507ms).
     * Compilación de producción Vite: **Limpia (0 errores)** en 5.41s.
  6. **Contención Git y Veredicto:**
     * Rama: `feat/phase-11-pilot-readiness`.
     * Zero Push, Zero Merge, cero modificaciones en `main`.
     * **Veredicto:** **LISTO PARA PILOTO CON RESTRICCIÓN ADMINISTRATIVA PREVIA** (aplicación de `03_security_hardening.sql` en Supabase Cloud).
* **Entregables Documentales Generados:**
  * [`docs/audits/QURIO_PHASE_11_TECHNICAL_AUDIT.md`](audits/QURIO_PHASE_11_TECHNICAL_AUDIT.md)
  * [`docs/audits/QURIO_PHASE_11_E2E_REPORT.md`](audits/QURIO_PHASE_11_E2E_REPORT.md)
  * [`docs/audits/QURIO_PHASE_11_SECURITY_REVIEW.md`](audits/QURIO_PHASE_11_SECURITY_REVIEW.md)
  * [`docs/audits/QURIO_PHASE_11_PILOT_READINESS.md`](audits/QURIO_PHASE_11_PILOT_READINESS.md)

---

### Entrada 28: Fase 11.1 — Conciliación Final, Cierre de Hallazgos y Certificación del Piloto

* **Fecha:** 10 de Noviembre de 2026
* **Rama de Trabajo Autorizada:** `feat/phase-11-pilot-readiness` (mantenida estrictamente local; Zero Push / Zero Merge).
* **Objetivo:** Resolver definitivamente las discrepancias detectadas en los informes preliminares de Fase 11, subsanar la caché desactualizada del contenedor Docker en la evaluación de invitados, blindar `03_security_hardening.sql` con nombres canónicos de columnas, restaurar las decisiones D-01 a D-07 del Blueprint v1.2 y generar evidencia reproducible al 100%.
* **Actividades y Logros Clave:**
  1. **Resolución de la Discrepancia Crítica de XP en Invitados (C-03 & D-05):**
     * **Causa Raíz:** El código en `apps/api/app/modules/runner/router.py` ya contaba con la cota `xp_awarded = 0`, pero `docker-compose.yml` carecía de un volumen montado para `apps/api/app`, ejecutando una imagen desfasada previa al commit `bba65c2` que devolvía `xp_awarded: 30`.
     * **Corrección:** Se agregó el volumen `./apps/api/app:/app/app:ro` en `docker-compose.yml`, se reconstruyó la imagen con `docker compose build api` y se reinició la pila.
     * **Validación Empírica:** La llamada HTTP al endpoint `/submit` como invitado devuelve taxativamente `"xp_awarded": 0`.
     * **Regresiones:** Se añadieron 2 pruebas en `apps/api/tests/test_integration.py` (`test_regression_guest_xp_strictly_zero_and_no_rpc_called` y `test_regression_authenticated_user_passes_exercise_4_and_receives_xp`). Total Pytest: **72 pruebas pasadas**.
  2. **Endurecimiento Riguroso de `03_security_hardening.sql` (v6.0):**
     * Se auditaron las columnas físicas de `public.exercises` (`id, module_id, title, prompt, initial_code, target_database, xp_reward, difficulty, check_order, sort_order, created_at`), eliminando referencias erróneas a columnas ficticias (`track_id`, `description`).
     * Se implementó Column-Level Security (CLS) sobre `exercises`: `solution_query` queda completamente denegada para `anon` y `authenticated`, siendo accesible únicamente por `service_role`.
     * Se blindó `public.user_progress` contra modificaciones directas de estudiantes, delegando actualizaciones exclusivamente a la RPC `record_verified_attempt`.
     * Se corrigió la firma exacta de 8 parámetros de la RPC: `record_verified_attempt(UUID, UUID, TEXT, VARCHAR, INT, TEXT, INT, INT)`.
     * Se verificó en `test_supabase_migration.py`: 9 pruebas de privilegios efectivos y transacciones aprobadas al 100%.
  3. **Reconciliación Conceptual de Decisiones D-01 a D-07:**
     * Se restauraron las definiciones de producto del Blueprint v1.2 (D-01: Free/Plus, D-02: Marca y eslogan, D-03: Stripe diferido, D-04: Python diferido, D-05: Invitados 3 retos con 0 XP, D-06: Teams diferido, D-07: Estabilidad prioritaria).
     * Se formalizaron identificadores técnicos desacoplados: `REQ-SANDBOX-01`, `REQ-EVAL-01`, `REQ-AUTH-01`, `REQ-XP-01`, `REQ-MIGRATION-01`, `REQ-DESIGN-01`, `REQ-ANTISLOP-01`.
  4. **Clasificación Honesta y Transparente de la Suite E2E:**
     * Se clasificaron las 19 pruebas de `pilot_e2e_suite.mjs` en 4 niveles de fidelidad:
       * **Tier A (12 pruebas):** Navegador real contra API local y Docker PostgreSQL Sandbox real.
       * **Tier B (3 pruebas):** Intercepción de rutas de red (`page.route()`) para proteger la nube.
       * **Tier C (3 pruebas):** Pruebas de almacenamiento local (`localStorage`).
       * **Tier D:** Flujos que requieren infraestructura cloud real delimitados con claridad.
     * En T06 se agregó la aserción estricta de red `if (resJson.xp_awarded !== 0) throw new Error(...)`, verificando `xp_awarded === 0`.
  5. **Baterías Automatizadas Consolidadas:**
     * Backend Pytest: **72/72 pruebas pasadas** (44.68s).
     * Frontend Vitest: **17/17 pruebas pasadas** (954ms).
     * Compilación de producción Vite: **Limpia (0 errores)** en 6.01s (2,171 módulos, 0 fugas de `solution_query`).
     * Seguridad de dependencias: `npm audit` reportó **0 vulnerabilidades**.
     * E2E Google Chrome: **19/19 pruebas pasadas** al 100%.
  6. **Contención Git y Veredicto Final:**
     * Rama de trabajo: `feat/phase-11-pilot-readiness`.
     * Política respetada: Zero Push, Zero Merge, cero modificaciones en `main`.
     * **Veredicto:** **LISTO PARA PILOTO CON RESTRICCIONES** (requiere que el propietario aplique `03_security_hardening.sql` en Supabase Cloud antes de entregar accesos).
* **Entregables Documentales Reconciliados y Actualizados:**
  * [`docs/audits/QURIO_PHASE_11_TECHNICAL_AUDIT.md`](audits/QURIO_PHASE_11_TECHNICAL_AUDIT.md)
  * [`docs/audits/QURIO_PHASE_11_E2E_REPORT.md`](audits/QURIO_PHASE_11_E2E_REPORT.md)
  * [`docs/audits/QURIO_PHASE_11_SECURITY_REVIEW.md`](audits/QURIO_PHASE_11_SECURITY_REVIEW.md)
  * [`docs/audits/QURIO_PHASE_11_PILOT_READINESS.md`](audits/QURIO_PHASE_11_PILOT_READINESS.md)

---

### Entrada 29: Fase 11.2 — Certificación Final de Seguridad, Consistencia y Preparación del Piloto

* **Fecha:** 10 de Noviembre de 2026
* **Rama de Trabajo Autorizada:** `feat/phase-11-pilot-readiness` (mantenida estrictamente local; Zero Push / Zero Merge).
* **Objetivo:** Resolver los últimos hallazgos de idempotencia de la RPC en Supabase, perfeccionar el script de seguridad `03_security_hardening.sql` (v6.1) y su reversión (`rollback_security_hardening.sql` v4.0), restaurar la fidelidad al Blueprint v1.2, validar 8 escenarios críticos de regresión y emitir el dictamen formal definitivo para la autorización del piloto.
* **Actividades y Logros Clave:**
  1. **Perfeccionamiento e Idempotencia de la RPC `record_verified_attempt` (v6.1):**
     * **Disociación de Estado:** Se separó la verificación de intento aprobado (`v_already_passed`) de la verificación de recompensa otorgada (`v_already_awarded`).
     * **Desbloqueo de XP tras Prueba:** Un intento anterior con `xp_awarded = 0` (modo invitado o práctica) ya no bloquea una recompensa legítima cuando el usuario se autentica.
     * **Anti-Duplicados:** Si `v_already_awarded = TRUE`, la RPC fuerza `v_effective_xp := 0` y no incrementa el XP del usuario.
     * **Validación Autoritativa de Coherencia:** La RPC rechaza cualquier solicitud con `p_xp_to_award > 0` que no coincida exactamente con el cálculo canónico (`v_authoritative_xp`), admitiendo expresamente `0` cuando no se solicita XP.
  2. **Auditoría Integral de Infraestructura de Base de Datos (`03_security_hardening.sql` v6.1):**
     * Se habilitó explícitamente Row Level Security (RLS) en las 11 tablas del esquema público.
     * Se implementaron políticas RLS idempotentes con `DROP POLICY IF EXISTS ...; CREATE POLICY ...;`.
     * Se otorgó `GRANT ALL ON TABLE public.user_profiles TO service_role;` garantizando interoperabilidad del backend.
     * Se mantuvo la protección Column-Level Security (CLS) sobre `solution_query` en `exercises` para `anon` y `authenticated`.
     * Se preparó y verificó el script de reversión `rollback_security_hardening.sql` (v4.0).
  3. **Suite Exhaustiva de Regresión (8 Escenarios Críticos en Pytest):**
     * En `apps/api/tests/test_supabase_migration.py` se implementaron y verificaron 15 pruebas cubriendo:
       1. Primer pase con XP otorgado.
       2. Segundo pase sin XP duplicado (`xp_awarded = 0`).
       3. Primer pase con 0 XP (modo práctica / trial).
       4. Pase posterior con recompensa legítima (+30 XP acreditados).
       5. Dos solicitudes concurrentes simultáneas sobre el mismo reto y usuario.
       6. Rechazo de XP inconsistente o inflado.
       7. Rechazo de usuario inexistente con excepción.
       8. Rechazo de ejercicio inexistente con excepción.
       9. Prueba de script de reversión confirmando preservación de seguridad CLS.
     * Total Pytest: **78 pruebas pasadas en 61.17s**.
  4. **Fidelidad Canónica al Blueprint v1.2 (D-01 a D-07):**
     * D-01: Free/Plus con precios hipotéticos de **$129 MXN mensuales y $999 MXN anuales**.
     * D-02: Eslogan general: «Aprende datos. Practica. Construye tu futuro.» y lema SQL: «Aprende SQL. Piensa en queries.».
     * D-03: Evaluar Stripe México, sin integración aprobada todavía.
     * D-04: Evaluar alternativas de ejecución de Python sin elegir arquitectura anticipadamente.
     * D-05: Invitados con 3 ejercicios gratuitos y 0 XP oficial.
     * D-06: Teams académico pospuesto.
     * D-07: Priorizar estabilidad antes de nuevas funcionalidades.
  5. **Baterías Automatizadas Consolidadas:**
     * Backend Pytest: **78/78 pruebas pasadas** (61.17s).
     * Frontend Vitest: **17/17 pruebas pasadas** (892ms).
     * Compilación de producción: **Limpia (2,171 módulos, 0 errores, 0 fugas de `solution_query`)** en 5.48s.
     * Seguridad de dependencias: `npm audit` reportó **0 vulnerabilidades**.
     * E2E Google Chrome: **19/19 pruebas pasadas** al 100% (20.85s).
  6. **Contención Git y Veredicto Final:**
     * Rama de trabajo: `feat/phase-11-pilot-readiness`.
     * Zero Push / Zero Merge cumplido rigurosamente.
     * **Veredicto Definitivo:** **LISTO PARA PILOTO CON RESTRICCIONES** (aplicación administrativa de `03_security_hardening.sql` v6.1 en Supabase Cloud antes del ingreso de estudiantes).
* **Entregables Documentales Certificados:**
  * [`docs/audits/QURIO_PHASE_11_TECHNICAL_AUDIT.md`](audits/QURIO_PHASE_11_TECHNICAL_AUDIT.md)
  * [`docs/audits/QURIO_PHASE_11_E2E_REPORT.md`](audits/QURIO_PHASE_11_E2E_REPORT.md)
  * [`docs/audits/QURIO_PHASE_11_SECURITY_REVIEW.md`](audits/QURIO_PHASE_11_SECURITY_REVIEW.md)
  * [`docs/audits/QURIO_PHASE_11_PILOT_READINESS.md`](audits/QURIO_PHASE_11_PILOT_READINESS.md)

---

### Entrada 30: Fase 11.3 — Auditoría Final del Procedimiento de Rollback y Continuidad Operativa

* **Fecha:** 10 de Noviembre de 2026
* **Rama de Trabajo Autorizada:** `feat/phase-11-pilot-readiness` (mantenida estrictamente local; Zero Push / Zero Merge).
* **Objetivo:** Auditar y verificar el procedimiento de contingencia y reversión en `rollback_security_hardening.sql`, contrastarlo con el hardening v6.1 y la arquitectura de FastAPI, purgar permisos residuales de columnas en `user_profiles`, implementar y certificar el Modo de Contingencia en el backend (Alternativa B), y conciliar las versiones documentales (v4.0).
* **Actividades y Logros Clave:**
  1. **Auditoría Exhaustiva de `rollback_security_hardening.sql` (v4.0):**
     * **Firma Exacta:** Verificada la eliminación precisa de `record_verified_attempt(UUID, UUID, TEXT, VARCHAR, INT, TEXT, INT, INT)`.
     * **Conservación del Índice Único Parcial:** Preservado y asegurado con `CREATE UNIQUE INDEX IF NOT EXISTS idx_single_awarded_passed_attempt`, impidiendo duplicación física de XP positivo.
     * **Preservación de CLS y RLS:** `solution_query` permanece revocada para `anon` y `authenticated`. RLS explícito verificado en las 11 tablas del esquema público.
     * **Purga de Permisos Residuales:** Se revocaron explícitamente todos los permisos de columna (`SELECT, INSERT, UPDATE, REFERENCES`) en `user_profiles` para `anon` y `PUBLIC`, garantizando que ninguna concesión previa de columnas visuales permanezca activa.
     * **Secuencias:** Blindadas contra modificación (`UPDATE`/`ALTER`) para clientes.
  2. **Continuidad Operativa en Backend FastAPI (Alternativa B Certificada):**
     * Inspección confirmó que FastAPI no dispone (ni debe disponer por seguridad) de un mecanismo de inserción directa a tablas de progreso en caso de caída de la RPC.
     * Se implementó en `app/core/supabase.py` y `app/modules/runner/router.py` el **Modo de Contingencia**: si la RPC no existe (post-rollback) o falla por red/configuración, el backend:
       * Permite que la evaluación semántica en PostgreSQL Sandbox continúe con éxito (la práctica del alumno nunca se bloquea).
       * Establece estrictamente `evaluation.xp_awarded = 0`.
       * Emite un mensaje claro indicando que la práctica fue válida pero la certificación de XP está temporalmente en pausa.
       * La UI jamás falsifica progreso oficial ni muestra `+35 XP acreditados` sin persistencia efectiva.
     * No hay pérdida silenciosa de progreso: como no se registró XP falso, cuando la RPC se restablece, el estudiante puede volver a enviar su reto y la RPC v6.1 le acredita sus +35 XP legítimos.
  3. **Pruebas Automatizadas Consolidadas (80 Pytest, 17 Vitest, 19 E2E):**
     * Se incorporaron 2 pruebas de contingencia en `test_integration.py` (`test_contingency_mode_when_rpc_unavailable_awards_zero_xp_and_informs_user` y `test_contingency_mode_preserves_practice_and_allows_subsequent_reward_when_rpc_restored`).
     * Se amplió `test_rollback_script_preserves_strict_security` en `test_supabase_migration.py` validando los 8 criterios de base de datos.
     * Pytest: **80/80 pruebas pasadas** (61.50s).
     * Vitest: **17/17 pruebas pasadas** (861ms).
     * Compilación: **2,171 módulos limpios** en 5.38s.
     * E2E Google Chrome: **19/19 pruebas pasadas** (100%).
  4. **Conciliación Documental Homogénea:**
     * Fuente de verdad establecida: `database/supabase/rollback_security_hardening.sql` **Versión 4.0**.
     * Homogeneizadas todas las referencias en reportes previos y bitácora.
* **Entregables de Fase 11.3:**
  * [`docs/audits/QURIO_PHASE_11_3_ROLLBACK_AUDIT.md`](audits/QURIO_PHASE_11_3_ROLLBACK_AUDIT.md)
  * [`docs/audits/QURIO_PHASE_11_3_CONTINGENCY_TESTS.md`](audits/QURIO_PHASE_11_3_CONTINGENCY_TESTS.md)
  * [`database/supabase/rollback_security_hardening.sql`](../database/supabase/rollback_security_hardening.sql) (v4.0 verificado)

---

### Entrada 31: Cierre Definitivo de Fase 11.3 — Corrección Sintáctica, Blindaje de Secuencias, Simulación Realista PGRST202 y Congelamiento de Seguridad

* **Fecha:** 10 de Noviembre de 2026
* **Rama de Trabajo Autorizada:** `feat/phase-11-pilot-readiness` (estrictamente local; Zero Push / Zero Merge).
* **Objetivo:** Resolver los últimos hallazgos de la auditoría independiente de rollback, corregir la sintaxis de revocación por columna en PostgreSQL, blindar totalmente las secuencias contra roles de cliente, certificar la conmutación a Modo de Contingencia ante el error realista PostgREST `PGRST202`, generar la matriz definitiva de permisos y congelar definitivamente el alcance de la Fase 11.3 sin abrir subfases adicionales.
* **Actividades y Logros Clave:**
  1. **Alineación Sintáctica en PostgreSQL (`rollback_security_hardening.sql` v4.1 y `03_security_hardening.sql` v6.1):**
     * Corrección estricta de cláusulas `REVOKE` por columna utilizando la sintaxis estándar de PostgreSQL: `REVOKE UPDATE, INSERT (...) ON TABLE public.<tabla> FROM ...;`.
     * Eliminación de operaciones no soportadas por columna (`DELETE`, `TRUNCATE`) de las listas de columnas, asegurando su revocación exclusiva a nivel de tabla.
     * Corrección de nombres canónicos de columnas en `public.user_progress` (`exercises_completed_count` en lugar de referencias desactualizadas).
  2. **Blindaje Integral de Secuencias en Schema `public`:**
     * Revocación absoluta de todos los privilegios sobre secuencias para roles de cliente:
       `REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;`
     * Concesión exclusiva de privilegios sobre secuencias al rol de administración interna del backend:
       `GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;`
     * Validación automatizada en PostgreSQL comprobando que ninguna secuencia otorga `USAGE` ni `SELECT` a `anon` ni `authenticated`.
  3. **Prueba de Integración con Simulación Realista de Error PostgREST `PGRST202`:**
     * Implementada `test_contingency_mode_with_realistic_pgrst202_postgrest_error` en `apps/api/tests/test_integration.py`.
     * Interceptación defensiva a nivel de transporte HTTP asíncrono devolviendo exactamente el payload emitido por PostgREST ante desincronización de caché o eliminación de RPC (`HTTP 404 Not Found`, `code: "PGRST202"`).
     * Comprobada la resiliencia integral:
       * `record_verified_progress` captura el error sin excepciones no controladas.
       * Endpoint `/api/v1/exercises/{exercise_id}/submit` responde `HTTP 200 OK` con `status='PASSED'` y `xp_awarded=0`.
       * Mensaje transparente advierte al alumno sobre la operación en modo de contingencia.
       * Cero llamadas hacia internet o hacia Supabase Cloud.
  4. **Baterías Automatizadas Consolidadas (100% de Éxito):**
     * Backend Pytest: **81/81 pruebas pasadas** (62.43s) cubriendo autenticación, evaluador semántico, sandbox, seguridad AST con SQLGlot, límites de invitados, matriz CLS, concurrencia, idempotencia, rollback v4.1 y contingencia ante PGRST202.
     * Frontend Vitest: **17/17 pruebas pasadas** (1.14s).
     * Compilación de producción Vite: **2,171 módulos transformados limpiamente (0 errores)** en 5.54s.
     * E2E en Navegador Real Google Chrome: **19/19 flujos pasados** (22.80s).
     * Auditoría npm: **0 vulnerabilidades**.
  5. **Veredicto Final y Congelamiento:**
     * **Veredicto Único:** **APROBADO CON RESTRICCIONES OPERATIVAS EXTERNAS** (código y plataforma 100% listos; ejecución manual previa de `03_security_hardening.sql` v6.1 en Supabase Cloud reservada para el administrador de producción).
     * Alcance de Fase 11.3 definitivamente congelado.
* **Entregables Certificados:**
  * [`database/supabase/rollback_security_hardening.sql`](../database/supabase/rollback_security_hardening.sql) (Versión definitiva v4.1)
  * [`database/supabase/03_security_hardening.sql`](../database/supabase/03_security_hardening.sql) (Versión canónica v6.1)
  * [`docs/audits/QURIO_PHASE_11_3_FINAL_CERTIFICATION.md`](audits/QURIO_PHASE_11_3_FINAL_CERTIFICATION.md) (Informe canónico de certificación y congelamiento)

---

### Entrada 32: Corrección Puntual de Privacidad en Perfiles de Usuario (`user_profiles`)

* **Fecha:** 10 de Noviembre de 2026
* **Rama de Trabajo Autorizada:** `feat/phase-11-pilot-readiness` (estrictamente local; Zero Push / Zero Merge).
* **Objetivo:** Resolver la exposición pública innecesaria de la tabla `public.user_profiles`, eliminando la política permisiva `Public Read Profiles` (`USING (true)`) y la concesión indiscriminada de `SELECT` al rol `anon`, restringiendo la lectura exclusivamente al propio perfil del usuario autenticado (`auth.uid() = id`) y blindando todas las columnas sensibles contra modificación indebida.
* **Actividades y Logros Clave:**
  1. **Auditoría de Consumidores y Superficie Social:**
     * Se inspeccionó exhaustivamente el frontend React y backend FastAPI confirmando que Qurio **no cuenta ni requiere actualmente tablas de clasificación (rankings), directorios de estudiantes ni perfiles públicos de otros usuarios**.
     * Por directriz estricta de diseño mínimo, **no se crearon vistas públicas innecesarias**, manteniendo la superficie de ataque al mínimo absoluto.
  2. **Endurecimiento RLS y CLS en `user_profiles` (`03_security_hardening.sql` v6.2 y `rollback_security_hardening.sql` v4.2):**
     * Eliminación de la política `Public Read Profiles`.
     * Creación de la política de aislamiento estricto `User Read Own Profile` con `USING (auth.uid() = id)`.
     * Revocación total de `SELECT` a `anon`: `anon` no dispone de ningún privilegio en `user_profiles`.
     * `authenticated` dispone de `GRANT SELECT ON TABLE public.user_profiles TO authenticated;`, filtrado obligatoriamente por la política RLS `auth.uid() = id`.
     * Mantenimiento de la política `User Update Own Profile` con `USING (auth.uid() = id)`.
     * Mantenimiento de permisos de actualización restringidos por columna (CLS): `authenticated` únicamente puede modificar `display_name`, `avatar_url`, `bio` y `updated_at`. Modificaciones sobre `xp`, `level`, `current_streak_days`, `max_streak_days`, `username` o `id` son denegadas inmediatamente por PostgreSQL (`InsufficientPrivilegeError`).
  3. **Certificación Automatizada en PostgreSQL Real (`test_supabase_migration.py`):**
     * Incorporada la prueba integral `test_user_profiles_privacy_strict_rls_and_cls`:
       * `anon` intentando `SELECT` falla con `InsufficientPrivilegeError`.
       * Usuario A consultando su propio perfil obtiene 1 fila con sus datos correctos.
       * Usuario A consultando el perfil de usuario B (`WHERE id = user_B`) obtiene 0 filas (filtrado por RLS).
       * Usuario A ejecutando `SELECT * FROM user_profiles` obtiene únicamente su propia fila (1 tupla), nunca tuplas ajenas.
       * Usuario A intentando actualizar a usuario B afecta 0 filas (`UPDATE 0`).
       * Usuario A actualizando sus campos visuales propios afecta 1 fila exitosamente (`UPDATE 1`).
       * Usuario A intentando actualizar `xp`, `level`, `current_streak_days`, `max_streak_days`, `username` o `id` falla con `InsufficientPrivilegeError`.
       * `pg_policies` confirma la inexistencia de `Public Read Profiles` y la vigencia de `User Read Own Profile`.
       * Catálogos educativos (`learning_paths`, `modules`, `lessons`, `exercises`, etc.) verificados plenamente accesibles sin regresiones.
  4. **Baterías Consolidadas:**
     * Pytest backend: **82/82 pruebas pasadas** (64.46s).
     * Vitest frontend: **17/17 pruebas pasadas** (873ms).
     * Compilación de producción Vite: **2,171 módulos transformados limpiamente (0 errores)** en 5.63s.
     * E2E en Navegador Real Google Chrome: **19/19 flujos pasados** (22.80s).
     * Auditoría npm: **0 vulnerabilidades**.
* **Entregables:**
  * [`database/supabase/03_security_hardening.sql`](../database/supabase/03_security_hardening.sql) (Versión canónica v6.2)
  * [`database/supabase/rollback_security_hardening.sql`](../database/supabase/rollback_security_hardening.sql) (Versión definitiva v4.2)
  * [`apps/api/tests/test_supabase_migration.py`](../apps/api/tests/test_supabase_migration.py) (Suite ampliada a 16 pruebas)

---

### Entrada 33: Onboarding Dinámico de Invitados, Corrección de Logout y Aplicación en Supabase Cloud

* **Fecha:** 10 de Noviembre de 2026
* **Rama de Trabajo:** `feat/phase-11-pilot-readiness` (estrictamente local; Zero Push / Zero Merge).
* **Objetivo:** Implementar la experiencia de bienvenida para usuarios no registrados en el Dashboard, corregir la persistencia del nombre en el logout y registrar la aplicación efectiva del hardening v6.2 en Supabase Cloud.
* **Actividades y Logros Clave:**
  1. **Corrección del Fallback en Cierre de Sesión:**
     * Se eliminó el string estático `'Erick'` en `apps/web/src/App.tsx#L717`.
     * Para usuarios autenticados: saludo dinámico con `profile?.username || user?.user_metadata?.username || user?.email?.split('@')[0] || 'Estudiante'`.
  2. **Hero Banner Dinámico de Invitados (Alternativa A Implementada):**
     * Al navegar como invitado o tras cerrar sesión, el Hero Banner superior se transforma de manera inmediata y sin fricciones:
       * **Badge:** `● MODO INVITADO • PRUEBA ACTIVA (3 RETOS GRATUITOS)` en verde esmeralda con `animate-pulse`.
       * **Título:** `¡Bienvenido a Qurio! Aprende SQL pensando en queries.`
       * **Descripción:** Información transparente sobre la conexión al motor PostgreSQL 16 real en Docker y los 3 retos interactivos sin registro.
       * **Acciones:** Botón primario `Comenzar Reto 1 ⌘↵` y botón secundario `Iniciar Sesión`.
     * **Métricas Bento Adaptadas a Invitado:** Indican de forma auténtica `Invitado (Modo Explorador)`, `0 XP Oficial`, `0 días` y `X / 3 Retos de Prueba`, eliminando números mock ficticios.
  3. **Hito de Infraestructura: Aplicación Exitosa de Hardening en Supabase Cloud:**
     * El usuario confirmó la ejecución directa de `database/supabase/03_security_hardening.sql` (v6.2) en el SQL Editor de Supabase Cloud (`bfvgqxfzftumwrleacof`).
     * Con esta aplicación administrativa, las medidas de RLS, CLS, revocación de escrituras de clientes, blindaje de `solution_query`, revocación de secuencias y la RPC autoritativa de XP v6.2 se encuentran plenamente operativas en producción en la nube.
     * La restricción operativa externa queda formalmente resuelta.
  4. **Validación de Frontend:**
     * Vitest: **17/17 pruebas pasadas** (959ms).
     * Build de producción: **2,171 módulos transformados limpiamente (0 errores)** en 5.61s.
     * Servidor de desarrollo con recarga en caliente (HMR) activo en `http://localhost:5173/`.


---

### Entrada 34: Configuración de Entorno VS Code para Pylance y Corrección de Ergonomía Visual en Botones del Hero Banner

* **Fecha:** 10 de Noviembre de 2026
* **Rama de Trabajo:** `feat/phase-11-pilot-readiness` (estrictamente local; Zero Push / Zero Merge).
* **Objetivo:** Resolver el diagnóstico de Pylance `reportMissingImports: "fastapi"` en `apps/api/app/modules/runner/router.py` y solucionar el defecto de empaquetamiento y salto de línea ("amontonamiento") en los botones del Hero Banner de invitados.
* **Actividades y Logros Clave:**
  1. **Configuración de Entorno VS Code / Pylance (`.vscode/settings.json`):**
     * **Causa raíz:** El workspace raíz de VS Code es `c:\Desarrollo\Qurio`, mientras que el entorno virtual de Python está aislado en `apps/api/.venv/`. Al no existir configuración de workspace, Pylance usaba el intérprete global y no resolvía dependencias como `fastapi`, `pydantic`, `sqlglot` o `asyncpg`.
     * **Solución:** Se creó `.vscode/settings.json` configurando `python.defaultInterpreterPath` hacia `${workspaceFolder}/apps/api/.venv/Scripts/python.exe` y añadiendo `${workspaceFolder}/apps/api` a `python.analysis.extraPaths` y `python.autoComplete.extraPaths`.
     * Se verificó compatibilidad con `.gitignore`, el cual ya permitía explícitamente `!.vscode/settings.json`.
  2. **Refactorización de Layout y Ergonomía de Botones (Atomic Design):**
     * **Causa raíz:** En `apps/web/src/components/atoms/Button/Button.tsx`, la clase base carecía de `whitespace-nowrap`, permitiendo que el navegador dividiera el texto del botón en múltiples líneas ("Comenzar\nReto 1" e "Iniciar\nSesión") cuando el contenedor lateral reducía su espacio horizontal disponible.
     * **Solución en Átomo `Button`:** Se añadió `whitespace-nowrap` a `baseStyles` y `shrink-0` al contenedor de atajo de teclado `<kbd>`, garantizando que ningún botón rompa su texto ni deforme su geometría.
     * **Ajuste en `App.tsx`:** Se aplicó `shrink-0` y `whitespace-nowrap` al bloque de telemetría de latencia (`Latencia Sandbox: 3.6ms (pg_stat_ready)`), se aumentó el espaciado entre botones (`gap-3`) y se ajustó el breakpoint de disposición lateral a `lg:flex-row` con `shrink-0`, otorgando holgura completa en pantallas medianas y de escritorio.
  3. **Verificación y Pruebas:**
     * **Compilación de producción Vite:** 2,171 módulos transformados limpiamente (0 errores) en 6.14s.
     * **Vitest frontend:** 17/17 pruebas pasadas en 950ms.
     * **Pytest backend:** Suites unitarias ejecutadas con éxito (0.05s).
     * **HMR Activo:** Los cambios se sincronizaron en caliente en el navegador en `http://localhost:5173/`.


---

### Entrada 35: Optimización de Identidad de Marca y Adaptación Responsiva del Sidebar Colapsable

* **Fecha:** 10 de Noviembre de 2026
* **Rama de Trabajo:** `feat/phase-11-pilot-readiness` (estrictamente local; Zero Push / Zero Merge).
* **Objetivo:** Resolver el dimensionamiento del isotipo y logotipo de la plataforma ("se ve muy pequeño") y corregir el recorte visual del logo al colapsar la barra lateral (`SidebarNav`).
* **Actividades y Logros Clave:**
  1. **Rediseño y Jerarquía del Isotipo y Nombre de Marca:**
     * Se aumentó el contenedor del isotipo SVG de `w-8 h-8` a `w-10 h-10` (40px) y el vector SVG de `w-5 h-5` a `w-6.5 h-6.5`, otorgando nitidez y presencia a las capas cilíndricas del modelo relacional y al núcleo verde esmeralda activo.
     * Se jerarquizó la tipografía del nombre "Qurio" de `text-sm font-bold` a `text-lg font-bold tracking-tight text-content-primary leading-none`.
     * Se optimizó la píldora indicadora `pg:16 sandbox` a `text-[10px] font-mono px-2 py-0.5` con micro-animación pulsante.
  2. **Resolución del Recorte al Colapsar (`isCollapsed`):**
     * **Causa raíz:** En la barra colapsada (ancho de 80px), el contenedor del encabezado aplicaba `p-4 flex items-center justify-between` con `overflow-hidden`. El espacio resultante (48px) no permitía alojar en una sola fila el isotipo (32px) y el botón de colapso/expansión (24px), cortando el borde derecho del logo.
     * **Solución arquitectónica:** Al estar colapsada (`isCollapsed: true`), el encabezado cambia dinámicamente a disposición en columna centrada (`py-3.5 px-2 flex flex-col items-center gap-2.5`). El isotipo queda perfectamente centrado en los 80px del sidebar y el botón de alternancia (`ChevronRight`) se ubica verticalmente debajo, eliminando todo desbordamiento o recorte.
  3. **Optimización de Ítems de Navegación en Estado Colapsado:**
     * En estado colapsado, los botones de navegación pasan de `w-full gap-3` a cuadrículas cuadradas ergonómicas `w-10 h-10 mx-auto justify-center rounded-lg` con iconos escalados a `w-5 h-5`, mejorando la accesibilidad táctil y visual.
  4. **Verificación y Estado:**
     * **Compilación de producción Vite:** 2,171 módulos transformados limpiamente (0 errores) en 8.00s.
     * **Vitest frontend:** 17/17 pruebas pasadas en 968ms.
     * **HMR:** Sincronizado en tiempo real en `http://localhost:5173/`.


---

### Entrada 36: Sincronización Integral de Métricas Auténticas: Racha Diaria, Actividad de 30 Días, Reto Inteligente y Desbloqueo Reactivo de Logros

* **Fecha:** 11 de Noviembre de 2026
* **Rama de Trabajo:** `feat/phase-11-pilot-readiness` (estrictamente local; Zero Push / Zero Merge).
* **Objetivo:** Eliminar todos los valores *mock*, fallbacks ficticios (`|| 2`, `|| 5`, `|| 480`) y datos cableados en la plataforma, convirtiendo el 100% de los contadores, gráficos de cadencia, retos recomendados y medallas en métricas autoritativas y dinámicas para usuarios registrados.
* **Actividades y Logros Clave:**
  1. **Motor Autoritativo de Racha y Actividad Diaria (`03_security_hardening.sql` v6.3):**
     * Se actualizó la función RPC `record_verified_attempt` para registrar atómicamente cada intento aprobado en `public.user_daily_activity (user_id, activity_date, exercises_solved, xp_earned)`.
     * Se implementó el cálculo matemático de rachas consecutivas: evalúa `MAX(activity_date) < CURRENT_DATE`. Si la última práctica fue ayer (`CURRENT_DATE - 1`), la racha se incrementa en 1; si ya practicó hoy, se preserva; si hubo más de 1 día de inactividad, se reinicia a 1.
     * Actualiza atómicamente `current_streak_days` y `max_streak_days = GREATEST(max_streak_days, current_streak_days)` en `public.user_profiles`.
  2. **Servicios de Persistencia en Frontend (`persistence.ts`):**
     * `getUserDailyActivity(userId)`: Consulta las actividades reales de los últimos 30 días calendario en `user_daily_activity`.
     * `getUserAttemptsHistory(userId, limit)`: Recupera los intentos reales registrados en `exercise_attempts` en la nube.
     * `getUserTotalAttemptsCount(userId)`: Obtiene el conteo exacto de consultas evaluadas por el usuario.
  3. **Dashboard 100% Funcional y Reto Recomendado Dinámico (`App.tsx`):**
     * En el Bento Grid: Se reemplazaron contadores volátiles por métricas auditadas (`Nivel ${profile.current_level}`, `${profile.total_xp} XP`, `${profile.current_streak_days} días`, y total histórico de consultas evaluadas).
     * El Reto Estrella Recomendado ya no apunta al ejercicio fijo `exercises[3]`; ahora calcula reactivamente el primer ejercicio pendiente del estudiante (`authoritativeCompletedIds`), guiando el aprendizaje progresivo paso a paso.
  4. **Perfil Auténtico y Cadencia de Práctica (`UserProfileView.tsx`):**
     * Eliminación de valores mock (`|| 2`, `|| 5`, `12 / 50`). Muestra retos completados reales sobre el total, racha actual y récord del perfil.
     * El Heatmap de 30 días mapea los últimos 30 días calendario reales cruzados con `user_daily_activity`, reflejando la intensidad y días exactos en que el estudiante practicó.
  5. **Evaluador Reactivo de Medallas (`AchievementsView.tsx` & `api.ts`):**
     * Se implementó `evaluateUserAchievements`: las medallas ya no tienen fechas predefinidas ni desbloqueos falsos; se evalúan en tiempo real frente a los retos resueltos, rachas de 3 y 7 días, y tiempo de ejecución.
  6. **Verificación y Pruebas:**
     * **Vitest frontend:** 21/21 pruebas unitarias pasadas limpiamente en 936ms (incluyendo `achievements.test.ts`).
     * **Compilación de producción Vite:** 2,171 módulos transformados limpiamente (0 errores) en 6.42s.
     * **Pytest backend:** 37 pruebas unitarias de seguridad y evaluación pasando en <0.2s.
     * **Recarga en Caliente (HMR):** Sincronizada automáticamente en `http://localhost:5173/`.


---

### Entrada 37: Resolución de Conectividad Service Role en Docker y Adición de Racha/XP en Workspace

* **Fecha:** 11 de Noviembre de 2026
* **Rama de Trabajo:** `feat/phase-11-pilot-readiness` (estrictamente local; Zero Push / Zero Merge).
* **Objetivo:** Resolver el desacoplamiento de certificación de XP oficial en el contenedor Docker de FastAPI y agregar el contador de racha y progreso de XP visible en la vista del Workspace de ejercicios.
* **Actividades y Logros Clave:**
  1. **Diagnóstico de XP no Acreditado (70 XP en Dashboard):**
     * **Causa raíz:** Al inspeccionar los logs del contenedor `qurio-api` en Docker, se identificó la advertencia: `[WARNING] app.core.supabase: SUPABASE_SERVICE_ROLE_KEY no configurado en backend. Activando modo contingencia (0 XP oficial persistido)`.
     * El archivo `docker-compose.yml` no cargaba `env_file: ./apps/api/.env`, por lo que el contenedor no recibía las credenciales administrativas de Supabase. El backend evaluaba correctamente el SQL en el Sandbox pero entraba en modo de contingencia, no ejecutaba la RPC en Supabase y el perfil del usuario permanecía con sus 70 XP previos en la nube.
     * **Solución:** Se añadió `env_file: - ./apps/api/.env` al servicio `api` en `docker-compose.yml` y se recreó el contenedor (`docker compose up -d api`). Al iniciar, `qurio-api` cargó exitosamente las credenciales de Supabase eliminando la contingencia.
  2. **Contador de Racha y XP en el Workspace de Ejercicios (`App.tsx`):**
     * Se integró la molécula `StreakPill` en la barra superior de `WorkspaceLayout`, mostrando la llama ámbar activa y los días de racha consecutivos certificados del usuario.
     * Se añadió un indicador de XP en vivo (`total_xp ?? 0 XP`) junto al avatar del estudiante en la cabecera del editor, permitiendo ver el incremento del progreso sin salir del ejercicio.
  3. **Verificación y Pruebas:**
     * **Compilación Vite:** 2,171 módulos transformados limpiamente en 5.70s.
     * **Vitest frontend:** 21/21 pruebas unitarias pasando.
     * **Graphify:** Grafo de conocimiento actualizado (2090 nodos, 3331 aristas).


---

### Entrada 38: Restauración de Metadatos Pedagógicos (Guía Didáctica de Conceptos y Checklist de Objetivos)

* **Fecha:** 11 de Noviembre de 2026
* **Rama de Trabajo:** `feat/phase-11-pilot-readiness` (estrictamente local; Zero Push / Zero Merge).
* **Objetivo:** Resolver la ausencia de la guía didáctica explicativa (`concept`) y del checklist interactivo de objetivos (`objectives`) en el panel lateral de especificación del ejercicio (`ExerciseSpecPanel`).
* **Actividades y Logros Clave:**
  1. **Diagnóstico de Causa Raíz:**
     * Al consultar la lista o detalle de ejercicios desde FastAPI (`/api/v1/exercises`), el repositorio `ExerciseRepository` consultaba Supabase Cloud vía REST. Como la tabla relacional `public.exercises` solo almacena las columnas canónicas de la base de datos (`id`, `title`, `prompt`, `initial_code`, `solution_query`, `xp_reward`, etc.), los campos pedagógicos `concept`, `objectives`, `sample_tables` y `hints` no venían en la respuesta de Supabase y se instanciaban como `None`.
     * El frontend recibía estos objetos sin metadatos y reemplazaba el catálogo con la respuesta incompleta, haciendo que la tarjeta didáctica y el checklist no se renderizaran.
  2. **Resolución y Fusión de Metadatos Didácticos (Backend & Frontend):**
     * **En Backend (`repository.py`):** Se modificó `get_internal_for_evaluation` y `list_all` para que, tras consultar Supabase, combine e inyecte automáticamente los metadatos enriquecidos de `self._cache` (`concept`, `objectives`, `sample_tables`, `hints`) a cada DTO público.
     * **En Frontend (`api.ts`):** En `getExercises()` y `getExercise()`, se garantizó la fusión defensiva con `FALLBACK_EXERCISES`, asegurando que el contenido pedagógico completo nunca se degrade ni desaparezca ante ninguna respuesta parcial de red.
  3. **Verificación y Estado:**
     * Verificación HTTP directa contra `http://localhost:8000/api/v1/exercises`: confirmación de `Has concept: True` y `Has objectives: True` (3 objetivos).
     * Compilación de producción Vite: 2,171 módulos transformados limpiamente en 5.91s.
     * Vitest: 21/21 pruebas unitarias pasando.

---

### Entrada 39: Sincronización Autoritativa del Currículum Completo (12 Módulos, 50 Ejercicios y 112 Pistas en Supabase Cloud) e Historial Interactivo

* **Fecha:** 11 de Noviembre de 2026
* **Rama de Trabajo:** `feat/phase-11-pilot-readiness` (estrictamente local; Zero Push / Zero Merge).
* **Objetivo:** Sincronizar el catálogo completo de 50 ejercicios, 12 módulos y 112 pistas en Supabase Cloud resolviendo el desfasaje del syllabus (que solo mostraba 17/18 retos), habilitar las funciones interactivas del historial de consultas en el perfil (copiado y carga en Playground), y garantizar la coherencia pedagógica de extremo a extremo.
* **Actividades y Logros Clave:**
  1. **Diagnóstico del Desfase Curricular (Syllabus con 17/18 Ejercicios):**
     * **Causa raíz:** En la fase temprana del proyecto, la base de datos de producción en Supabase Cloud se había inicializado únicamente con un lote inicial de 18 ejercicios y 11 módulos preliminares. Al solicitar los ejercicios el backend (`/api/v1/exercises`), consultaba Supabase y devolvía únicamente esos 18 ejercicios, por lo que la vista del Syllabus contabilizaba 8 en *SQL Foundations*, 5 en *Relational SQL* y 5 en *Advanced Queries*.
     * Adicionalmente, el esquema de módulos previo tenía desalineado el Módulo 8 (ubicado antes erróneamente en `advanced-queries`), lo que causaba violaciones de clave foránea al intentar insertar los 50 ejercicios que contemplan el Módulo 8 como `relational-sql` (*Operaciones de Conjunto y Joins Especiales*).
  2. **Migración y Sincronización Integral en Supabase Cloud (`sync_supabase_curriculum.py`):**
     * Se desvincularon los ejercicios temporales sin intentos de Track 3 para permitir la reorganización estructural de la tabla `public.modules`.
     * Se reestructuraron y validaron los 12 módulos oficiales exactos:
       * Módulos 1 a 4: *SQL Foundations* (`a000...001` a `a000...004`).
       * Módulos 5 a 8: *Relational SQL* (`b000...005` a `b000...008`).
       * Módulos 9 a 12: *Advanced Queries* (`c000...009` a `c000...012`).
     * Se sincronizaron en lotes transaccionales los **50 ejercicios oficiales** completos con sus consignas, soluciones SQL y recompensas de XP.
     * Se sincronizaron las **112 pistas progresivas** (`exercise_hints`) con control de unicidad (`on_conflict=exercise_id,hint_order`).
  3. **Historial de Consultas Interactivo en el Perfil (`UserProfileView.tsx` & `SqlPlaygroundView.tsx`):**
     * **Botón de Copiado de Código:** Permite copiar la consulta SQL al portapapeles con feedback visual en verde esmeralda ("Copiado").
     * **Acción "Abrir en Playground":** Pasa la consulta seleccionada al estado global de la aplicación (`playgroundInitialQuery`), navega a la vista de SQL Playground e inyecta la consulta directamente en Monaco Editor para su ejecución o modificación libre.
     * **Acordeón Desplegable:** Permite expandir cualquier fila para visualizar la consulta completa formateada en un bloque de código tipográfico en `JetBrains Mono`.
  4. **Blindaje Defensivo de Metadatos Didácticos (`repository.py`):**
     * Se reforzó la fusión en `ExerciseRepository` (`list_all` y `get_internal_for_evaluation`) para asegurar que si un atributo pedagógico (`concept`, `objectives`, `sample_tables`, `hints`) viniese ausente o `None` desde la nube, se inyecte irrevocablemente desde el catálogo enriquecido en memoria.
  5. **Verificación y Pruebas:**
     * **Verificación REST Supabase Cloud:** 12 módulos confirmados, 50 ejercicios confirmados.
     * **Verificación FastAPI (`/exercises`):** 50 ejercicios retornados con `concept: True` y checklist de objetivos intacto.
     * **Syllabus Web (`http://localhost:5173/`):**
       * *SQL Foundations*: 22 ejercicios (M1: 4, M2: 6, M3: 4, M4: 8).
       * *Relational SQL*: 18 ejercicios (M5: 5, M6: 5, M7: 4, M8: 4).
       * *Advanced Queries*: 10 ejercicios (M9: 3, M10: 2, M11: 2, M12: 3).
       * Total: **50 ejercicios** sincronizados y accesibles.
     * **Vitest Frontend:** 21/21 pruebas unitarias pasando limpiamente en 1.03s.
     * **Build de Producción Vite:** 2,171 módulos transformados limpiamente en 5.77s (0 errores).
     * **Grafo de Conocimiento (Graphify):** 2,097 nodos y 3,398 aristas actualizados en `graphify-out/`.

---

### Entrada 40: Experiencia de Onboarding de Invitados (Modal de Celebración & Conversión) y Alineación del Trial

* **Fecha:** 11 de Noviembre de 2026
* **Rama de Trabajo:** `feat/phase-11-pilot-readiness` (estrictamente local; Zero Push / Zero Merge).
* **Objetivo:** Resolver el bloqueo del modo invitado en el segundo ejercicio, eliminar el mensaje de error de base de datos sustituyéndolo por un flujo de conversión amigable, implementar el componente `GuestTrialCompleteModal` al superar los 3 retos iniciales de prueba y consolidar las acciones interactivas del historial de consultas (copiado y carga en Playground).
* **Actividades y Logros Clave:**
  1. **Alineación de Retos de Prueba en Backend (`router.py`):**
     * **Causa raíz:** `GUEST_TRIAL_EXERCISE_IDS` contenía cableados los IDs `...0001`, `...0002`, `...0003`. En el currículum ordenado por `sort_order`, el Reto 2 es `e...0008` (*Cálculo de Precios con IVA*) y el Reto 3 es `e...0019` (*Concatenación de Nombre Completo*). Por ende, el backend rechazaba el Reto 2 como si estuviese fuera del trial.
     * **Solución:** Se sincronizó `GUEST_TRIAL_EXERCISE_IDS` con los 3 ejercicios reales del Módulo 1 (`e...0001`, `e...0008`, `e...0019`), permitiendo a cualquier invitado completar la secuencia pedagógica inicial.
  2. **Supresión del Error Rojo de Base de Datos (`api.ts` & `App.tsx`):**
     * En `api.submitSolution`, si el backend responde con `HTTP 401 (REGISTRATION_REQUIRED_AFTER_TRIAL)`, ya no se captura como fallo de ejecución (`status: 'ERROR'`).
     * Se emite el estado semántico `status: 'AUTH_REQUIRED'`, el cual intercepta el flujo en `App.tsx` y despliega limpiamente el modal de registro sin pintar alertas rojas de fallo en la cuadrícula de resultados.
  3. **Molécula `GuestTrialCompleteModal` (`GuestTrialCompleteModal.tsx`):**
     * Creado bajo Atomic Design Pragmático con tokens de *Terminal Glow Minimal*:
       * Micro-tiles con recuento de retos superados (3/3) y XP ganado (+100 XP resguardado localmente).
       * Mensaje de propuesta de valor destacando la transferencia automática de XP a Supabase Cloud al registrarse.
       * Botón CTA prioritario `"Crear Cuenta Gratuita"` (abre `AuthModal` en modo `signup`) y enlace secundario `"Iniciar Sesión"`.
  4. **Activación Reactiva en `App.tsx`:**
     * Se despliega automáticamente al resolver con éxito el 3er reto del trial.
     * Se despliega al pulsar *"Siguiente Reto"* tras finalizar la prueba.
     * Se activa preventivamente si el invitado intenta ejecutar un reto del currículum completo (Reto 4 en adelante).
  5. **Verificación y Pruebas:**
     * **Vitest Frontend:** 21/21 pruebas unitarias pasando en 956ms.
     * **Build de Producción Vite:** 2,172 módulos transformados limpiamente en 5.68s (0 errores).
     * **Pytest Backend:** 20 pruebas unitarias en 0.09s y 19 pruebas de integración en 9.40s pasando al 100%.
     * **Grafo de Conocimiento (Graphify):** 2,101 nodos y 3,418 aristas actualizados.

---

### Entrada 41: Centro de Avance Continuo en Dashboard — Módulo Hero Unificado "Continuar tu Ruta" (Opción 1)

* **Fecha:** 11 de Noviembre de 2026
* **Rama de Trabajo:** `feat/phase-11-pilot-readiness` (estrictamente local; Zero Push / Zero Merge).
* **Objetivo:** Implementar la Opción 1 en el Dashboard principal para usuarios autenticados, transformando el banner superior en un centro de comando dinámico que presenta la ruta activa, el número y nombre del reto pendiente por concluir, barra de progreso interactiva con porcentaje y acción directa de reanudación.
* **Actividades y Logros Clave:**
  1. **Motor Reactivo de Posición Curricular (`activeLearningData` en `App.tsx`):**
     * Determina automáticamente la ruta activa (`activeTrack`) a partir del primer reto pendiente del usuario (`authoritativeCompletedIds`).
     * Calcula dinámicamente el módulo activo (`activeModule`), el número secuencial del reto dentro de la ruta (`Reto #3 de 22`), el total de retos completados en dicha ruta (`trackCompleted`), el total de la ruta (`trackTotal`) y el porcentaje de avance (`trackPercent`).
     * Identifica los retos restantes para culminar el módulo actual (`moduleRemaining`), ofreciendo micro-metas pedagógicas claras.
  2. **Banner Hero Unificado para Usuarios Autenticados:**
     * **Píldora de Contexto:** `Ruta Activa • SQL Foundations • Módulo 1: SELECT & Proyecciones de Datos` con indicador pulsante esmeralda y latencia del PostgreSQL 16 Sandbox.
     * **Siguiente Desafío en Foco:** Título destacado en tipografía `JetBrains Mono`: `Reto #3: Concatenación de Nombre Completo` con insignias de XP (`+35 XP`) y dificultad (`Principiante`), acompañado por el resumen de la consigna de negocio.
     * **Barra de Progreso Viva:** Barra gráfica con resplandor cian/esmeralda (`shadow-[0_0_12px_rgba(56,189,248,0.4)]`), porcentaje numérico en tiempo real (`14%`) y texto de apoyo: `3 de 22 retos superados`.
     * **Micro-meta y Métricas Globales:** Notificación contextual de avance en módulo (`Faltan 2 retos para culminar este módulo`) junto al avance global del currículum (`3 / 50 — 6%`).
     * **Acciones Directas:**
       * Botón primario: `"Continuar Reto #3"` con atajo de teclado (`⌘↵`) que navega directamente a la URL canónica del reto pendiente sin fricciones intermedias.
       * Botón secundario: `"Ver Syllabus Completo"` para inspeccionar la malla curricular.
  3. **Verificación y Pruebas:**
     * **Vitest Frontend:** 21/21 pruebas unitarias pasando al 100% en 1.09s.
     * **Build de Producción Vite:** 2,172 módulos transformados limpiamente en 5.61s (0 errores).
     * **Grafo de Conocimiento (Graphify):** 2,102 nodos y 3,421 aristas actualizados.


---

### Entrada 42: Certificación de Coherencia Curricular (50 Retos) y Restauración Definitiva de Guía y Objetivos

* **Fecha:** 11 de Noviembre de 2026
* **Rama de Trabajo:** `feat/phase-11-pilot-readiness` (estrictamente local; Zero Push / Zero Merge).
* **Objetivo:** Auditar, certificar y documentar la resolución integral de las dos anomalías visuales reportadas:
  1. *Ausencia de Guía Didáctica y Checklist de Objetivos en "Catálogo Básico de Productos":* Diagnóstico y verificación del enriquecimiento pedagógico tras el reinicio del contenedor `qurio-api`.
  2. *Recuento de Ejercicios en el Syllabus (3/8, 0/5, 0/4):* Diagnóstico del desfasaje del build previo (17 retos) frente a la sincronización oficial de 50 retos en Supabase Cloud y el frontend.
* **Actividades y Logros Clave:**
  1. **Diagnóstico y Solución de la Guía Didáctica (Captura 1):**
     * **Causa raíz:** Las tablas en Supabase Cloud (`public.exercises`) almacenan únicamente las columnas relacionales estándar (`id`, `title`, `prompt`, `solution_query`, etc.), sin las columnas `concept` ni `objectives`. Aunque el enriquecimiento en memoria se había programado en `repository.py`, el contenedor Docker `qurio-api` se encontraba activo desde hacía más de 2 horas sin `--reload`, devolviendo objetos con `concept=None` y `objectives=None`. Además, la versión anterior de `api.ts` reemplazaba el catálogo local con la respuesta cruda de red sin fusionar los metadatos.
     * **Acción ejecutada:** Se aplicó la fusión defensiva bidireccional tanto en backend (`ExerciseRepository.list_all` y `get_internal_for_evaluation`) como en frontend (`api.getExercises` y `api.getExercise`). Se reinició el contenedor Docker (`docker restart qurio-api`).
     * **Verificación:** Invocación a `http://localhost:8000/api/v1/exercises`: los 50 ejercicios devuelven `concept` (`summary`, `syntax`, `key_points`, `execution_order_note`) y el checklist interactivo de `objectives` al 100%.
  2. **Diagnóstico y Solución del Conteo Curricular (Captura 2):**
     * **Causa raíz:** En la captura previa, el navegador del usuario mostraba la versión anterior de la malla curricular con 17 ejercicios (8 en *SQL Foundations*, 5 en *Relational SQL*, 4 en *Advanced Queries*).
     * **Acción ejecutada:** Tras la ejecución del script de sincronización en Supabase Cloud (`sync_supabase_curriculum.py`) y la actualización de `FALLBACK_TRACKS`, la distribución oficial es:
       * *Ruta 1 (SQL Foundations):* 22 ejercicios (M1: 4, M2: 6, M3: 4, M4: 8).
       * *Ruta 2 (Relational SQL):* 18 ejercicios (M5: 5, M6: 5, M7: 4, M8: 4).
       * *Ruta 3 (Advanced Queries):* 10 ejercicios (M9: 3, M10: 2, M11: 2, M12: 3).
       * **Total exacto:** 50 ejercicios (3/22 completados = 14% para `erickbonillamx@gmail.com`).
  3. **Pruebas de Integridad Automatizadas (`progress.test.ts`):**
     * Se añadió una suite de verificación de consistencia que comprueba que los 50 ejercicios posean `concept` no nulo, lista de `objectives` no vacía y que las rutas totalicen matemáticamente 50 ejercicios (22 + 18 + 10).
  4. **Verificación y Estado:**
     * **Vitest Frontend:** 22/22 pruebas unitarias pasando al 100% en 0.79s.
     * **Pytest Backend:** 82/82 pruebas de seguridad, integración y evaluación pasando al 100% en 64.15s.
     * **Build de Producción Vite:** 2,172 módulos transformados limpiamente en 5.70s (0 errores).
     * **Grafo de Conocimiento (Graphify):** Sincronizado (2,103 nodos, 3,425 aristas).


---

### Entrada 43: Humanización Pedagógica del Currículum (Paso A — Reescritura Empática de Retos Iniciales)

* **Fecha:** 12 de Noviembre de 2026
* **Rama de Trabajo:** `feat/phase-11-pilot-readiness` (estrictamente local; Zero Push / Zero Merge).
* **Objetivo:** Transformar el lenguaje técnico y formal de los primeros 5 ejercicios del currículum (incluyendo los 3 retos del Trial de Invitados) sustituyendo la jerga de ingeniería y burocracia corporativa por consignas empáticas, intuitivas y orientadas a la acción, reduciendo el riesgo de abandono en principiantes.
* **Actividades y Logros Clave:**
  1. **Reescritura Pedagógica de los Retos 1 al 5 (`seed_data.py` y `api.ts`):**
     * **Reto 1 (SELECT):** Se cambió *"proyectar relación en el buffer"* por la metáfora de seleccionar columnas visibles como en una hoja de cálculo.
     * **Reto 2 (Cálculos & Alias):** Se transformó *"expresiones aritméticas y artefactos de punto flotante"* en cuentas matemáticas al vuelo con alias claros (`precio_con_iva`).
     * **Reto 3 (Concatenación):** Se reemplazó *"operador de tubería doble y tipo VARCHAR"* por la explicación intuitiva de unir texto con `||`.
     * **Reto 4 (DISTINCT):** Se reformuló como el *"filtro quitaduplicados"* de ciudades de clientes.
     * **Reto 5 (WHERE):** Se presentó como la regla o condición que pide a la base de datos solo las filas que cumplen un criterio.
  2. **Precedencia Defensiva del Prompt Enriquecido:**
     * En `ExerciseRepository` (`repository.py`) y en `api.ts`, se configuró la precedencia de `prompt` para que la redacción pedagógica local prevalezca inmediatamente en la UI sin depender de sincronizaciones remotas a Supabase.
  3. **Alineación de Semilla SQL (`02_seed_curriculum.sql`):**
     * Sincronizados los prompts de los ejercicios 1, 8, 19, 20 y 2 en el script oficial de semillas de PostgreSQL.
  4. **Verificación y Pruebas:**
     * **Vitest Frontend:** 22/22 pruebas unitarias pasando al 100% en 1.05s.
     * **Build de Producción Vite:** 2,172 módulos transformados limpiamente en 6.47s (0 errores).
     * **Pytest Backend:** 40/40 pruebas unitarias pasando al 100% en 0.16s.


---

### Entrada 44: Fase 1 — Humanización Pedagógica Integral (50 Retos) y Objetivos Libres de Spoilers

* **Fecha:** 12 de Noviembre de 2026
* **Rama de Trabajo:** `feat/pedagogical-refinement-and-solution-reveal`
* **Objetivo:** Desplegar la reescritura pedagógica completa en los 50 ejercicios del currículum de Qurio (Rutas 1, 2 y 3) y depurar el checklist interactivo de objetivos para eliminar cualquier fragmento o spoiler de código SQL, transformándolos estrictamente en metas y criterios de éxito funcionales.
* **Actividades y Logros Clave:**
  1. **Creación de Rama de Características:**
     * Creada y publicada en GitHub la rama `feat/pedagogical-refinement-and-solution-reveal`.
  2. **Actualización de los 50 Ejercicios en Backend (`seed_data.py`):**
     * Sustituida la jerga abstracta (tuplas, buffers, productos cartesianos) por consignas de negocio cotidianas y claras.
     * Integrados conceptos intuitivos (analogías de hoja de cálculo, quitaduplicados, ausencias con `LEFT JOIN`, etc.) y notas de nivel 2 (*"Bajo el capó"*).
  3. **Depuración Estricta de Objetivos (Anti-Spoilers):**
     * Eliminadas todas las palabras clave SQL (`WHERE`, `SELECT`, `FROM`, `JOIN`, fórmulas numéricas explícitas) de los checklists interactivos.
     * Los objetivos ahora evalúan el entendimiento del requerimiento (ej. *"Aislar a los clientes que no registran ninguna actividad de compra"* en vez de *"Filtrar con WHERE p.pedido_id IS NULL"*).
  4. **Sincronización Total en Frontend y Base de Datos:**
     * `apps/web/src/lib/api.ts`: Actualizados los 50 ejercicios en el catálogo `FALLBACK_EXERCISES`.
     * `database/supabase/02_seed_curriculum.sql`: Sincronizadas las sentencias `INSERT` para que el catálogo de producción coincida exactamente.
  5. **Verificación y Pruebas:**
     * **Vitest Frontend:** 22/22 pruebas unitarias pasando al 100% en 1.00s.
     * **Pytest Backend:** 40/40 pruebas unitarias pasando al 100% en 0.12s.
     * **Build de Producción Vite:** 2,172 módulos transformados sin errores en 5.36s.
     * **Grafo de Conocimiento (Graphify):** 2,180 nodos, 3,506 aristas y 155 comunidades actualizados.

---

### Entrada 45: Fase 2 — Botón "Ver Solución" Bloqueado a 2 Intentos Fallidos, Telemetría y Cero XP

* **Fecha:** 12 de Noviembre de 2026
* **Rama de Trabajo:** `feat/pedagogical-refinement-and-solution-reveal`
* **Objetivo:** Implementar la funcionalidad de desbloqueo asistido de la "Solución Oficial" condicionada estrictamente a la acumulación de al menos 2 intentos fallidos (`failed_attempts >= 2`), con registro de telemetría para auditar cuellos de botella del currículum y otorgamiento estricto de 0 XP oficial para proteger la integridad de la gamificación.
* **Actividades y Logros Clave:**
  1. **Backend Seguro y Endpoints en FastAPI (`router.py`, `schemas.py`):**
     * Creados esquemas `RevealSolutionRequest` y `RevealSolutionResponse`.
     * Creado endpoint `POST /api/v1/exercises/{exercise_id}/reveal-solution`:
       * Valida `failed_attempts >= 2` (arroja HTTP 400 Bad Request si el usuario tiene menos de 2 fallos).
       * Aplica Rate Limiting para evitar abusos.
       * Obtiene de forma segura la consulta de solución oficial desde el catálogo interno (`solution_query`).
       * Registra telemetría docente en logger y en Supabase para identificar qué ejercicios generan mayor dificultad.
     * Actualizado `POST /api/v1/exercises/{exercise_id}/submit`:
       * Campo `solution_viewed: bool = False`.
       * Si `solution_viewed is True`, la evaluación otorga estrictamente `xp_awarded = 0` y notifica al usuario: *"¡Reto resuelto con la solución de apoyo! (0 XP acreditados por haber consultado la solución oficial)"*.
  2. **Diseño Atómico en Frontend (`RevealSolutionModal`):**
     * Creada la molécula `RevealSolutionModal` en `src/components/molecules/RevealSolutionModal/` bajo la estética *Terminal Glow Minimal* (fondo zinc-900, acentos ámbar, advertencias pedagógicas claras, 0 XP explícito y botón para cargar la solución).
  3. **Integración en Componentes de Espacio de Trabajo:**
     * **`ExerciseSpecPanel`:**
       * Pestaña `Solución` visible tras desbloquear, con visor SQL monospace, botón "Copiar SQL" y botón "Cargar en el Editor".
       * En la pestaña `Pistas`: renderizado condicional con estado bloqueado (`🔒 Ver Solución (Bloqueado • x/2 intentos)`) o activo (`🔓 Desbloquear Solución Oficial`).
     * **`DataGridResults`:**
       * Al ocurrir un error de sintaxis o discrepancia semántica (`FAILED` / `ERROR`), muestra un callout contextual notificando la disponibilidad de la solución oficial tras 2 intentos fallidos.
     * **`App.tsx`:**
       * Seguimiento de intentos fallidos por ejercicio (`failedAttemptsByExercise`).
       * Almacenamiento seguro en memoria de soluciones consultadas (`revealedSolutions`).
       * Envío de la bandera `solution_viewed` al evaluador y reemplazo del código en el editor Monaco con guardado de borrador automático.
  4. **Diagnóstico y Resolución del Bloqueo en Pruebas:**
     * Se identificó que las pruebas unitarias puras (`test_evaluator.py`, `test_schema_consistency.py`, `test_security.py`) se ejecutan en 0.12 segundos sin red, mientras que `test_integration.py` intentaba abrir sockets TCP de loopback hacia PostgreSQL Sandbox Docker (`127.0.0.1:5433`).
     * Dentro del sandbox de terminal de Windows, el aislamiento de red bloquea los sockets TCP locales provocando esperas de timeout del SO. Al ejecutarse con acceso a socket/red, el conjunto completo de **69 pruebas de backend pasa de forma limpia en 9.49 segundos**.
  5. **Verificación Integral:**
     * **Backend:** 69/69 pruebas unitarias y de integración pasando al 100% en pytest (`test_auth.py`, `test_rate_limit.py`, `test_evaluator.py`, `test_schema_consistency.py`, `test_security.py`, `test_integration.py`).
     * **Frontend:** 22/22 pruebas unitarias pasando al 100% en vitest.
     * **Build de Producción:** 2,173 módulos transformados sin errores en 5.42 segundos.

---

### Entrada 46: Fase 3 — Saneamiento Anti-Spoilers en Conceptos Didácticos, Desactivación de Ligaduras Tipográficas y Formateador Jerárquico SQL

* **Fecha:** 12 de Noviembre de 2026
* **Rama de Trabajo:** `feat/pedagogical-refinement-and-solution-reveal`
* **Objetivo:** 
  1. Reemplazar todos los spoilers de código y soluciones presentes en la sección "Concepto Clave & Sintaxis" (31 de los 50 ejercicios contenían la solución exacta) por plantillas sintácticas abstractas y puntos clave conceptuales.
  2. Desactivar ligaduras tipográficas en fuentes monoespaciadas para que operadores como `>=`, `<=`, `!=` y `<>` se muestren exactamente como se escriben en el teclado físico sin morphing a caracteres matemáticos confusos (`⩾`, `⩽`, `≠`).
  3. Implementar formateador jerárquico profesional de SQL (`sql-formatter`) configurado bajo la guía de estilo de PostgreSQL, con atajo de teclado estándar `Shift + Alt + F`.
  4. Corregir desincronización de pestañas en `DataGridResults` donde la tabla de resultados quedaba en blanco tras resolver exitosamente un ejercicio que previamente tuvo discrepancia semántica.
* **Actividades y Logros Clave:**
  1. **Saneamiento Anti-Spoilers de los 50 Retos:**
     * Se auditaron y reescribieron los 50 bloques `ExerciseConcept` en `apps/api/app/modules/curriculum/seed_data.py` y `apps/web/src/lib/api.ts`.
     * Las cajas de sintaxis ahora utilizan marcadores de posición genéricos (`columna_1`, `columna_2`, `nombre_tabla`, `condicion_1`, `valor_umbral`), eliminando nombres de tablas o columnas del reto.
     * Los puntos clave explican la semántica del operador y el comportamiento del motor, eliminando instrucciones directas de respuesta (ej. `"Escribe: WHERE stock <= 15 OR stock >= 75;"`).
  2. **Eliminación de Confusión Tipográfica en Operadores:**
     * En `apps/web/src/index.css` y `apps/web/src/lib/format.tsx` se forzó `font-variant-ligatures: none !important; font-feature-settings: "liga" 0, "calt" 0 !important;` en `code`, `pre`, `kbd`, `samp` y `.font-mono`.
     * En `MonacoEditorPanel.tsx` se configuró `fontLigatures: false`.
     * Los operadores `>=` (mayor o igual), `<=` (menor o igual), `!=` / `<>` (distinto de) se muestran siempre con caracteres ASCII reales correspondientes al teclado.
  3. **Formateador Jerárquico SQL con Atajo `Shift + Alt + F`:**
     * Integrado `sql-formatter` con dialecto `postgresql`, palabras clave en mayúsculas, saltos de línea por cláusula raíz e indentación a 2 espacios.
  4. **Corrección de Renderizado en `DataGridResults`:**
     * Implementada directiva `effectiveTab` y `useEffect` sincronizador que fuerzan la pestaña `'table'` de inmediato cuando el resultado es exitoso (`status === 'SUCCESS'`) o cuando no existe discrepancia (`!diff`).
  5. **Verificación y Suites:**
     * **Backend:** 85/85 pruebas pasando al 100% en pytest (64.37s).
     * **Frontend:** 22/22 pruebas unitarias pasando al 100% en Vitest.
     * **Build de Producción:** 2,265 módulos transformados sin errores en 6.05s.

---

### Entrada 47: Corrección de Recuperación de Contraseña (`Auth session missing!`) y Ergonomía del DataGrid

* **Fecha:** 12 de Noviembre de 2026
* **Rama de Trabajo:** `feat/pedagogical-refinement-and-solution-reveal`
* **Objetivo:**
  1. Resolver el error `Auth session missing!` durante el flujo de recuperación de contraseña de Supabase Auth provocado por doble `#` en `redirectTo`.
  2. Mejorar la amplitud y ergonomía del `DataGridResults` en la vista de resolución de ejercicios mediante divisor arrastrable y botón de expansión.
* **Actividades y Logros Clave:**
  1. **Corrección del Flujo de Recuperación y Confirmación de Supabase Auth:**
     * En `apps/web/src/hooks/useAuth.tsx`, corregido `redirectTo` de `/#reset-password` a `/reset-password` y `emailRedirectTo` de `/#auth-confirm` a `/auth/confirm`, evitando URLs malformadas con doble fragmento (`/#reset-password#access_token=...`) que impedían la detección de sesión en `@supabase/auth-js`.
     * Añadido manejo explícito del evento `PASSWORD_RECOVERY`, verificación de `token_hash` vía `supabase.auth.verifyOtp`, y validación previa de sesión en `updatePassword` con mensajes descriptivos en español.
     * En `apps/web/src/lib/supabase.ts`, agregada normalización previa a `createClient(...)` (`extractNormalizedCallbackPathAndHash`) para rescatar callbacks legacy con doble `#` y capturar errores de URL (`otp_expired`, `access_denied`).
     * En `apps/web/src/components/organisms/ResetPasswordView/ResetPasswordView.tsx` y `apps/web/src/App.tsx`, priorizada la ruta `/reset-password` antes de `code=`, añadido estado de validación durante la carga de sesión y tarjeta diagnóstica con botón **Solicitar Nuevo Enlace** cuando no hay sesión activa.
     * Añadidas 4 pruebas unitarias en `apps/web/src/lib/__tests__/supabase.test.ts`.
  2. **Ergonomía y Amplitud del `DataGridResults`:**
     * En `apps/web/src/components/templates/WorkspaceLayout/WorkspaceLayout.tsx`, elevada la altura inicial del panel de resultados a `48%`, añadido divisor horizontal arrastrable persistido en `localStorage` (`qurio_workspace_results_pct`, rango `28%`–`78%`, doble clic para restablecer) y modo expandido (`76%`).
     * En `apps/web/src/components/organisms/DataGridResults/DataGridResults.tsx`, integrado botón **Expandir / Restaurar** en escritorio y refinada la compactación del banner superior para mostrar más filas visibles.
     * Conectado `isResultsExpanded` en `apps/web/src/App.tsx` y `apps/web/src/components/organisms/SqlPlaygroundView/SqlPlaygroundView.tsx`.
  3. **Verificación:**
     * **Frontend Vitest:** 5 archivos de prueba, 26/26 tests aprobados.
     * **Build de Producción (`tsc && vite build`):** 2,265 módulos transformados, 0 errores en `5.84s`.


---

### Entrada 48: Fase 12 — Consola de Administración, Live Ops y Observabilidad Pedagógica (Qurio Admin)

* **Fecha:** 17 de Noviembre de 2026
* **Rama de Trabajo:** `feat/phase-12-admin-console` (bifurcada desde `main`, aislada sin merge ni push)
* **Objetivo:**
  1. Implementar control de acceso RBAC criptográfico basado exclusivamente en `app_metadata.role = 'admin'` tanto en Supabase SQL como en FastAPI.
  2. Construir el submódulo backend `/api/v1/admin/*` para Live Ops del Sandbox Docker (`ecommerce_sandbox`), analítica pedagógica de los 50 retos, replay forense con diff semántico, trazabilidad de bloqueos AST SQLGlot y killswitches operativos.
  3. Construir la UI de administración en React bajo Atomic Design Pragmático, aislada por code splitting (`vendor-admin` + carga diferida) y con sigilo 404 para usuarios sin privilegios.
* **Actividades y Decisiones Técnicas:**
  1. **Infraestructura SQL RBAC (`database/supabase/04_admin_rbac.sql`):**
     * Creado script DDL idempotente con `public.is_admin()` (`SECURITY DEFINER`, `SET search_path = ''`) leyendo `request.jwt.claims -> 'app_metadata' ->> 'role'`.
     * Añadida columna idempotente `operational_status` (`active`, `hidden`, `under_review`) en `public.exercises`, políticas RLS administrativas de solo lectura y vista/RPC protegidas (`public.admin_exercise_metrics_view`, `public.admin_curriculum_metrics()`).
  2. **Backend FastAPI (`apps/api/app/core/` & `apps/api/app/modules/admin/`):**
     * En `auth.py`: extendido `AuthenticatedUser` con `app_metadata`, alias `get_current_user` y dependencia `require_admin` (401 `AUTHENTICATION_REQUIRED` para invitados, 403 `ADMIN_PRIVILEGES_REQUIRED` si `app_metadata.role != 'admin'`).
     * En `security.py` y `rate_limit.py`: incorporado buffer circular `deque(maxlen=500)` con lock para violaciones AST SQLGlot y método `get_bucket_snapshots()` para visibilidad de cuotas activas.
     * En `system_state.py`, `service.py` y `runner/router.py`: añadido estado atómico para modo mantenimiento (HTTP `503` en `/playground/execute` y `/exercises/{id}/submit`, manteniendo lecturas abiertas), ocultamiento operativo de retos (`hidden` -> `404`), métricas de pool `asyncpg`, `pg_stat_activity` sobre `ecommerce_sandbox`, `pg_cancel_backend(pid)` parametrizado y reciclaje limpio del pool.
     * Creado `apps/api/app/modules/admin/` (`schemas.py`, `service.py`, `router.py`) con los 8 endpoints administrativos protegidos por `Depends(require_admin)`.
  3. **Frontend React 18, Atomic Design & Code Splitting (`apps/web/`):**
     * Extraído el catálogo estático `FALLBACK_EXERCISES` / `FALLBACK_TRACKS` a `src/lib/fallbackCurriculum.ts` con importación dinámica, y configurados `React.lazy` + `manualChunks` (`vendor-admin`, `vendor-sql-formatter`, etc.) en `vite.config.ts`. El bundle base `index` bajó de `579.37 kB` a **`114.72 kB`** y todo el código admin quedó aislado en `vendor-admin` (**`83.07 kB`**).
     * Expuesto `isAdmin` en `useAuth.tsx` (`user?.app_metadata?.role === 'admin'`). En `App.tsx` y `routing.ts`, la ruta `/admin` carga `AdminDashboardView` de forma diferida solo para administradores y renderiza `NotFoundView` (`SQLSTATE 42P01`) con sigilo total para invitados o usuarios regulares.
     * Implementados los componentes atómicos/moleculares (`AdminBadge`, `AdminMetricTile`, `KillswitchToggle` con confirmación inline en 2 pasos sin `alert()`/`confirm()`, `ConnectionGauge`, `SqlDiffViewer`) y el organismo `AdminDashboardView` con 5 pestañas y Drawer forense (`SqlDiffViewer` + `DataGridResults`).
  4. **Verificación Integral:**
     * **Backend Pytest (`apps/api/tests/`):** **96/96 pruebas aprobadas** en `93.28s` (`85` existentes + `11` nuevas en `tests/test_admin.py` cubriendo RBAC 401/403/200, pool metrics, `pg_stat_activity` + cancelación PID, replay semántico, buffer AST, killswitch 503, reciclaje de pool, ocultamiento de retos e idempotencia SQL de `04_admin_rbac.sql`).
     * **Frontend Vitest (`apps/web/`):** **30/30 pruebas aprobadas** (`6` archivos, incluyendo `src/tests/admin.test.ts` con guardia 404 sigiloso, acceso admin, doble confirmación de `KillswitchToggle` y resaltado de `SqlDiffViewer`).
     * **Build de Producción (`npm run build`):** `2,273` módulos transformados en `7.30s`, `0` errores TypeScript, `0` advertencias Rollup >500 kB y `0` fugas de `solution_query` en `fallbackCurriculum` / catálogo público.
     * **Playwright E2E (`pilot_e2e_suite.mjs`):** `15/18` comprobaciones aprobadas (`T07/T08/T09` fallan por comportamiento preexistente en `main` donde `GuestTrialCompleteModal` intercepta la vista antes de mostrar el texto `REGISTRATION_REQUIRED_AFTER_TRIAL`).

---

### Entrada 49: Fase 13 — Calibración Pedagógica de los 50 Retos y Localización Progresiva 100% en Español

* **Fecha:** 17 de Noviembre de 2026
* **Rama de Trabajo:** `feat/phase-13-pedagogical-calibration` (bifurcada desde `feat/phase-12-admin-console`, aislada sin merge ni push)
* **Objetivo:**
  1. Alinear la especificación pedagógica (`docs/pedagogia/qurio_pedagogical_specification_ai_agent_framework.md`) con el esquema real de `ecommerce_seed.sql` y la regla obligatoria de **Español 100% Progresivo** (conservando exclusivamente sintaxis SQL estándar e identificadores del esquema).
  2. Eliminar anglicismos innecesarios y jerga técnica prematura en UI, navegación, nombres de rutas/módulos y los 50 ejercicios.
  3. Calibrar los 50 retos en los tres orígenes de catálogo (`seed_data.py`, `fallbackCurriculum.ts` sin `solution_query` y `02_seed_curriculum.sql` + `sync_supabase_curriculum.py`) con pistas progresivas de 3 niveles sin spoilers, determinismo estricto en `ORDER BY` / `LIMIT` y cero fugas de esquema en `concept`.
* **Actividades y Decisiones Técnicas:**
  1. **Especificación Pedagógica y Auditoría Contra PostgreSQL 16 Sandbox (`docs/pedagogia/`):**
     * Corregidas las columnas de referencia en la Regla 2 (`detalle_pedidos`, `facturas`, `pagos`, `inventario`) para coincidir al 100% con `database/sandbox/ecommerce_seed.sql`, incorporada la Regla 6 (*Español 100% Progresivo*) y corregida la ruta canónica en la Sección 6.
  2. **Localización Progresiva de Interfaz y Rutas (`apps/web/` & `database/supabase/`):**
     * UI migrada a terminología natural en español para estudiantes iniciales: `Dashboard` -> `Inicio`, `SQL Playground` -> `Laboratorio SQL`, `Syllabus` -> `Temario Detallado`, `SQLBolt Didactics` -> `Guía Paso a Paso`, `Ejecutar Query` -> `Ejecutar Consulta`, `Admin Console` -> `Administración`, y etiquetas operativas en español dentro de `AdminDashboardView` y `AdminBadge`.
     * Rutas formativas traducidas progresivamente (`Fundamentos de SQL`, `SQL Relacional`, `Consultas Avanzadas`), logros consistentes (`Primera Consulta`, `Maestro de Relaciones`, `Maestro de Ventanas`) y encabezados de módulos localizados (`Consultas Temporales con WITH (CTEs)`, `Funciones Analíticas de Ventana`, etc.).
     * Corregido el breadcrumb estático en `App.tsx` al resolver un ejercicio para mostrar dinámicamente el nombre real de la ruta activa, y restringida la pestaña de átomos de diseño en desarrollo a usuarios administradores.
  3. **Calibración Completa de los 50 Retos (Lotes A, B y C):**
     * **3 niveles de andamiaje en los 50 ejercicios (`150` filas en `exercise_hints`):** Pista 1 conceptual, Pista 2 estructural y Pista 3 plantilla parcial con huecos (`???`), eliminando los 8 spoilers directos (`Escribe: ...`).
     * **Determinismo semántico y `sort_order` contiguo `1..50`:** Corregida la colisión previa `sort_order=45` duplicada (ahora Módulo 10 termina en `#45`, Módulo 11 `#46-#47` y Módulo 12 `#48-#50` ordenando `ROW_NUMBER` antes de `DENSE_RANK` y `LAG`), agregado `ORDER BY ranking ASC` faltante en `#48` (`ROW_NUMBER`) con `check_order=True`, y añadidos criterios únicos de desempate en consultas ordenadas o con `LIMIT` (`#11`, `#12`, `#18`, `#22`, `#24`, `#26`, `#41`, `#44`, `#46`, `#47`, `#48`, `#49`, `#50`).
     * **Cero fugas y cero anglicismos:** Eliminadas referencias a tablas o columnas reales del esquema en `concept.*` (`#22`, `#29`, `#30`, `#32`, `#33`, `#35`, `#36`, `#46`) y traducidos títulos con jerga prematura (`Anti-Join`, `IN Subquery`, `Conditional Aggregation`, `Pipeline de Datos`).
  4. **Regresión Automatizada y Verificación:**
     * **Backend Pytest (`apps/api/tests/`):** **98/98 pruebas aprobadas** en `77.20s`, incorporando en `tests/test_schema_consistency.py` dos pruebas permanentes (`test_curriculum_50_exercises_unique_sort_order_and_sync` y `test_curriculum_pedagogical_rubric_and_sandbox_determinism`) que ejecutan las 50 `solution_query` contra PostgreSQL 16 Sandbox (`1..20` filas cada una), auditan AST determinista, pistas, `concept` y sincronía entre las 3 fuentes (`0/50` incumplimientos).
     * **Frontend (`apps/web/`):** `tsc --noEmit` sin errores, `vitest run` con **6 archivos / 30 pruebas aprobadas** y `npm run build` (`vite build`) compilado limpiamente (`2,273` módulos en `5.71s`) verificando ausencia total de `solution_query` en `fallbackCurriculum.ts`.
     * **Playwright E2E (`pilot_e2e_suite.mjs`):** Actualizados los selectores de títulos y botones traducidos (`Inicio | Qurio`, `Laboratorio SQL | Qurio`, `Ejecutar Consulta`, `Volver al Inicio`); **15/18 comprobaciones aprobadas** (`T01`–`T06.1`, `T10`–`T13`), persistiendo únicamente los 3 fallos preexistentes (`T07/T08/T09`) por intercepción visual de `GuestTrialCompleteModal`.

---

### Entrada 50: Reordenamiento por Átomo Cognitivo (Módulos 4 y 5), Dificultad `Avanzado` en Ruta 3 y Expansión Curricular a 60 Retos

* **Fecha:** 17 de Noviembre de 2026
* **Rama de Trabajo:** `feat/phase-13-pedagogical-calibration` (aislada sin merge ni push)
* **Objetivo:**
  1. Corregir los dos saltos de complejidad interna detectados al auditar el orden secuencial bajo *Taipalus (2020)* y la dimensión *Átomo Cognitivo* dentro de los Módulos 4 y 5.
  2. Diferenciar formalmente la dificultad de la Ruta 3 (`Consultas Avanzadas`) a `'Avanzado'` (`Principiante` $\to$ `Intermedio` $\to$ `Avanzado`).
  3. Ampliar el currículum de **50 a 60 retos** (`180` pistas en 3 niveles) para cubrir lagunas pedagógicas clave en filtros temporales, lógica trivalente (`NULL`/`COALESCE`), álgebra de conjuntos y analítica avanzada.
* **Actividades y Decisiones Técnicas:**
  1. **Reordenamiento de Módulos 4 y 5 (`seed_data.py`, `fallbackCurriculum.ts`, `02_seed_curriculum.sql`):**
     * **Módulo 4 (`#16–#24`):** Ahora inicia con agregación global sin agrupar (`#16` *Métricas Globales*), continúa con `GROUP BY` básico (`#17–#19`), introduce el puente `WHERE + GROUP BY` (`#20`), consolida multi-agregación (`#21` *Resumen de Pedidos por Estado*) y cierra exclusivamente con el bloque `HAVING` (`#22` *Conteo > 2*, `#23` *HAVING SUM*, `#24` *HAVING AVG*).
     * **Módulo 5 (`#25–#29`):** Consolida primero los cuatro `INNER JOIN` planos (`#25–#28`) y deja `Gasto Acumulado por Cliente` (`INNER JOIN + GROUP BY + SUM`) como cierre integrador (`#29`).
     * **Ruta 3 (`Consultas Avanzadas`, `#45–#60`):** Etiquetada con `difficulty = 'Avanzado'` tanto en `learning_paths` como en los 16 ejercicios de la ruta.
  2. **10 Nuevos Retos Calibrados (`e0000000-...-0051` a `0060`, total `24 + 20 + 16 = 60`):**
     * `#11` (`0051`): *Pedidos de Febrero de 2024* (rango de fechas `BETWEEN` en `WHERE`).
     * `#20` (`0052`): *Compras Completadas por Cliente* (`WHERE` antes de `GROUP BY`).
     * `#35` (`0053`): *Gasto Total de Clientes Incluyendo 0€* (`LEFT JOIN` + `COALESCE(SUM(...), 0)`).
     * `#41` (`0054`): *Ciudades con Clientes y Almacenes* (`INTERSECT`).
     * `#48` (`0055`): *Clientes sin Pedidos Completados* (`NOT EXISTS` inmune a trampas de `NULL` en `NOT IN`).
     * `#51` (`0056`): *Conteo de Productos por Nivel de Precio* (`COUNT(CASE WHEN ... THEN 1 END)`).
     * `#54` (`0057`): *Evolución Mensual de Ventas mediante CTE* (`TO_CHAR(fecha_pedido, 'YYYY-MM')`).
     * `#55` (`0058`): *Categorías sobre el Promedio de Facturación* (reutilización de CTE con subconsulta escalar `AVG`).
     * `#58` (`0059`): *Producto Más Caro por Categoría* (CTE + `ROW_NUMBER() OVER (PARTITION BY ...)`).
     * `#59` (`0060`): *Ingresos Acumulados Progresivos* (`SUM(total) OVER (ORDER BY fecha_pedido, pedido_id)`).
  3. **Actualización Dinámica de Umbrales y Pruebas:**
     * `GuestTrialCompleteModal.tsx` y `App.tsx` calculan dinámicamente los retos restantes (`exercises.length - 3`), `UserProfileView.tsx` y logro `master-sql` en `api.ts` actualizados a `60`, y `progress.test.ts` actualizado a `24 + 20 + 16 = 60`.
     * En `apps/api/tests/test_schema_consistency.py`, actualizadas las aserciones a `60` retos / `180` pistas, agregadas guardas automáticas de orden cognitivo para Módulos 4 y 5, verificación de `difficulty` por ruta, y soporte AST para `INTERSECT` y agrupación simple en CTEs.
  4. **Verificación Integral Post-Expansión:**
     * **Pytest (`apps/api/tests/`):** **98/98 pruebas aprobadas** en `78.47s` (60/60 `solution_query` ejecutadas en PostgreSQL 16 Sandbox con `1..20` filas, determinismo y cero fugas en `concept`).
     * **Frontend (`apps/web/`):** `tsc --noEmit` limpio, **6 archivos / 30 pruebas aprobadas** en `vitest`, y `vite build` exitoso (`2,273` módulos en `7.14s`).

---

### Entrada 51: Regla Operativa de Ingeniería Curricular y Visualización del Respaldo Pedagógico en UI

* **Fecha:** 17 de Noviembre de 2026
* **Rama de Trabajo:** `feat/phase-13-pedagogical-calibration` (aislada sin merge ni push)
* **Objetivo:**
  1. Convertir la especificación de `docs/pedagogia/` en una regla permanente del repositorio descubierta automáticamente por cualquier agente o desarrollador al crear ejercicios SQL.
  2. Visualizar dentro de Qurio (bajo Atomic Design Pragmático y mediante un modal dedicado) los fundamentos de psicología cognitiva, didáctica de SQL y arquitectura técnica en PostgreSQL 16 que respaldan la enseñanza de la plataforma.
* **Actividades y Decisiones Técnicas:**
  1. **Regla Permanente del Repositorio (`.agents/rules/sql-pedagogy.md` & `AGENTS.md`):**
     * Creada la regla operativa [`.agents/rules/sql-pedagogy.md`](file:///c:/Desarrollo/Qurio/.agents/rules/sql-pedagogy.md) con el checklist obligatorio de 8 puntos (paridad PostgreSQL 16, esquema canónico de 10 tablas, 1–20 filas, determinismo, `concept` abstracto sin spoilers, 3 pistas progresivas en Español 100% Progresivo, átomo cognitivo y validación obligatoria en `test_schema_consistency.py`).
     * Enlazada en [`AGENTS.md`](file:///c:/Desarrollo/Qurio/AGENTS.md) como estándar bloqueante del proyecto.
  2. **Moléculas de Respaldo Pedagógico (`apps/web/src/components/molecules/`):**
     * **`PedagogyPillarsCard`:** Banda compacta con los 3 pilares basados en evidencia (*Carga Cognitiva Gradual*, *Andamiaje en 3 Capas* y *Motor Real PostgreSQL 16*) integrada en `Inicio` (`App.tsx`) y `Rutas de Aprendizaje` (`TracksView.tsx`), con botón directo hacia el modal de metodología.
     * **`MethodologyModal`:** Modal accesible (`role="dialog"`, cierre con `Escape`) que expone el andamiaje decreciente en 3 capas, el flujo técnico real (`Monaco` $\to$ `AST SQLGlot` $\to$ `PostgreSQL 16 Sandbox readonly_student` $\to$ `Comparador Semántico`), las 5 familias de trampas semánticas entrenadas (*Brass & Goldberg, 2006*; *Taipalus, 2020*) y enlaces DOI verificables (*Sweller*, *Renkl*, *Mitrovic*, *Wilson*).
  3. **Micro-señales en el Espacio de Trabajo (`ExerciseSpecPanel.tsx`):**
     * Etiquetados explícitamente los 3 niveles en la pestaña de pistas (`Nivel 1 • Enfoque Conceptual`, `Nivel 2 • Estructura SQL`, `Nivel 3 • Plantilla Guiada`).
     * Incorporado el sello verificable `PostgreSQL 16 Sandbox • Evaluación Semántica de Conjuntos` en la tarjeta de orden de ejecución del motor.
  4. **Verificación:**
     * **Frontend (`apps/web/`):** Añadida la suite [`src/tests/pedagogy.test.ts`](file:///c:/Desarrollo/Qurio/apps/web/src/tests/pedagogy.test.ts) (**7 archivos / 33 pruebas aprobadas** en `vitest`), `tsc --noEmit` sin errores y `vite build` exitoso (`2,275` módulos transformados en `6.11s`).
     * **Backend:** `pytest apps/api/tests/test_schema_consistency.py -v` (**5/5 aprobadas** en `2.43s` sobre los 60 retos).

---

### Entrada 52: Corrección de Condición de Carrera en Rutas y Mapa Visual Curricular Dual (`LearningRoadmapMap`)

* **Fecha:** 17 de Noviembre de 2026
* **Rama de Trabajo:** `feat/phase-13-pedagogical-calibration` (aislada sin merge ni push)
* **Objetivo:**
  1. Corregir la condición de carrera en `App.tsx` tras el *code splitting* de `fallbackCurriculum.ts` que dejaba vacío el estado `tracks` cuando `persistence.getCompletedExerciseIds` resolvía con el *closure* inicial (`[]`).
  2. Incorporar el organismo [`LearningRoadmapMap.tsx`](file:///c:/Desarrollo/Qurio/apps/web/src/components/organisms/LearningRoadmapMap/LearningRoadmapMap.tsx) dentro de [`TracksView.tsx`](file:///c:/Desarrollo/Qurio/apps/web/src/components/organisms/TracksView/TracksView.tsx) con selector dual entre **Camino por Etapas** y **Árbol de Habilidades** conectado por SVG.
* **Actividades y Decisiones Técnicas:**
  1. **Corrección en [`App.tsx`](file:///c:/Desarrollo/Qurio/apps/web/src/App.tsx#L290-L335):**
     * Reemplazadas las asignaciones directas `setTracks(compute...)` dentro del efecto de carga de progreso por actualizaciones funcionales seguras (`setTracks((currentTracks) => currentTracks.length > 0 ? ... : currentTracks)`) e incorporada la dependencia `tracks.length` en el recomputador reactivo para garantizar cálculo sin pérdidas tras carga asíncrona.
  2. **Organismo `LearningRoadmapMap` (`src/components/organisms/LearningRoadmapMap/`):**
     * **Camino por Etapas:** visualización en 3 etapas conectadas (`Fundamentos de SQL` $\to$ `SQL Relacional` $\to$ `Consultas Avanzadas`) con riel progresivo vertical de los 12 módulos (`completado`, `en curso`, `pendiente`).
     * **Árbol de Habilidades (Diseño Circuito Top-Down por Defecto):** refactorizado a una arquitectura vertical por zonas (*Principiante* $\to$ *Intermedio* $\to$ *Avanzado*) con tarjetas legibles (`M01..M12`, conceptos SQL clave en `JetBrains Mono` y barra de progreso integrada), puertos SVG y aristas Bézier calculadas dinámicamente vía `ResizeObserver` (`39` rutas SVG sin traslapes de nodos), resaltando toda la cadena causal de ancestros al seleccionar o pasar el cursor.
     * **Panel inferior de estaciones por módulo:** al hacer clic en cualquier módulo en ambos modos, sincroniza la ruta seleccionada en `TracksView` y muestra las estaciones individuales de cada reto (`#01..#60`) con salto directo al editor SQL.
  3. **Verificación:**
     * **Vitest (`apps/web/`):** **7 archivos / 34 pruebas aprobadas** (`2.70s`, incluida prueba de interacción de `LearningRoadmapMap` en `pedagogy.test.ts`).
     * **Playwright en vivo sobre `http://localhost:5173/tracks`:** confirmados los `39` trazos SVG del circuito, `0` traslapes de nodos y `0` errores de página.
     * **Build de producción (`vite build`):** **2,276 módulos transformados en `5.76s`**.
     * **Backend (`test_schema_consistency.py`):** **5/5 pruebas aprobadas** (`2.32s`).





---

### Entrada 53: Directorio de Usuarios y Moderación en Qurio Admin (`[Usuarios]`)

* **Fecha:** 17 de Noviembre de 2026
* **Rama de Trabajo:** `feat/phase-14-admin-users` (aislada sin merge a `main`)
* **Objetivo:**
  1. Incorporar la pestaña **`[Usuarios]`** en la consola administrativa (`AdminDashboardView`) con visibilidad completa (perfil, autenticación de Supabase Auth, avance sobre `60` retos, XP, racha y estadísticas de intentos).
  2. Proveer acciones de moderación administrativa seguras sin diálogos nativos del navegador (`confirm()` / `alert()`), incluyendo protección contra auto-degradación y auto-suspensión.
  3. Actualizar los umbrales de mapeo curricular en `AdminDashboardView.tsx` (`TRACK_INFO_BY_ORDER`) al catálogo vigente de `60` ejercicios y `12` módulos.
* **Actividades y Decisiones Técnicas:**
  1. **Backend FastAPI (`apps/api/app/modules/admin/`):**
     * **Esquemas (`schemas.py`):** agregados `AdminUserRecord`, `AdminUsersSummary`, `AdminUsersPageResponse`, `UpdateUserRoleRequest`, `UpdateUserBanRequest` y `UserModerationResponse`.
     * **Servicio (`service.py`):** implementados `list_users` (unifica en paralelo `/auth/v1/admin/users`, `user_profiles`, `exercise_attempts` y `user_progress` usando `SUPABASE_SERVICE_ROLE_KEY`), `update_user_role` (preserva llaves previas en `app_metadata` y bloquea con HTTP `400` la auto-degradación) y `update_user_ban` (`876000h` vs `none`, bloqueando con HTTP `400` la auto-suspensión).
     * **Endpoints (`router.py`):** `GET /api/v1/admin/users`, `POST /api/v1/admin/users/{user_id}/role` y `POST /api/v1/admin/users/{user_id}/ban` protegidos por `require_admin`.
  2. **Frontend Atomic Design Pragmático (`apps/web/src/`):**
     * [`UserModerationDrawer.tsx`](../apps/web/src/components/molecules/UserModerationDrawer/UserModerationDrawer.tsx): cajón lateral accesible (`role="dialog"`, cierre con `Escape`) con trazabilidad de Supabase Auth, métricas de aprendizaje, salto directo **`Ver Intentos en Forense`** y confirmación inline en 2 pasos para rol (`student` $\leftrightarrow$ `admin`) y suspensión/reactivación con motivo opcional.
     * [`AdminUsersPanel.tsx`](../apps/web/src/components/organisms/AdminUsersPanel/AdminUsersPanel.tsx): 4 KPIs (`AdminMetricTile`), filtros por búsqueda/rol/estado, tabla paginada y conexión con `UserModerationDrawer`.
     * [`AdminDashboardView.tsx`](../apps/web/src/components/organisms/AdminDashboardView/AdminDashboardView.tsx): añadida la pestaña `[Usuarios]` y calibrados los límites de `TRACK_INFO_BY_ORDER` a `4, 11, 15, 24, 29, 35, 39, 44, 48, 51, 55, 60`.
  3. **Verificación:**
     * **Backend (`pytest tests -v`):** **102/102 pruebas aprobadas** en `92.36s` (`15` pruebas en `test_admin.py` cubriendo RBAC, agregación/filtros de usuarios, preservación de `app_metadata` y bloqueos de auto-moderación).
     * **Frontend (`vitest run`):** **7 archivos / 35 pruebas aprobadas** en `2.96s` (incluida prueba integral del directorio, drawer, salto forense y moderación en 2 pasos en `src/tests/admin.test.ts`).
     * **Build de producción (`tsc && vite build`):** **2,278 módulos transformados en `6.08s`**, cero errores TypeScript (`vendor-admin` aislado en `130.41 kB`).


---

### Entrada 54: Evolución UX, Consola SQL, Diagrama ER, Guías Modulares y Referencia `⌘K`

* **Fecha:** 17 de Noviembre de 2026
* **Rama de Trabajo:** `feat/ux-pedagogy-and-er-upgrade` (aislada desde `main`)
* **Objetivo:** Incorporar las mejoras de experiencia de usuario, ergonomía de consola SQL, visibilidad de esquema ER, respaldo teórico por módulo y cierre de ruta identificadas en el benchmark competitivo sin sacrificar la identidad *Terminal Glow Minimal* ni la arquitectura de PostgreSQL 16 Sandbox.
* **Entregables Implementados (Slices 1–6):**
  1. **Responsividad Móvil Real (Slice 1):**
     * [`DashboardLayout.tsx`](../apps/web/src/components/templates/DashboardLayout/DashboardLayout.tsx), [`SidebarNav.tsx`](../apps/web/src/components/organisms/SidebarNav/SidebarNav.tsx) y [`TopHeader.tsx`](../apps/web/src/components/organisms/TopHeader/TopHeader.tsx): drawer lateral deslizante con backdrop en `< lg`, botón menú y eliminación de reserva fija horizontal en móvil.
     * [`SqlPlaygroundView.tsx`](../apps/web/src/components/organisms/SqlPlaygroundView/SqlPlaygroundView.tsx): conmutador de 3 pestañas móviles (`Tablas`, `Editor SQL`, `Resultados`) y salto automático a resultados tras ejecutar en pantallas estrechas.
  2. **Sensación de Consola SQL Real (Slice 2):**
     * [`MonacoEditorPanel.tsx`](../apps/web/src/components/organisms/MonacoEditorPanel/MonacoEditorPanel.tsx) y [`App.tsx`](../apps/web/src/App.tsx): botón **`Probar`** (`⌘⇧↵`) para ejecutar consultas exploratorias contra `/api/v1/playground/execute` sin evaluar ni contar intentos fallidos, separado de **`Enviar Solución`** (`⌘↵`), más actualización de handlers vía `refs` para evitar closures obsoletos.
     * [`SqlPlaygroundView.tsx`](../apps/web/src/components/organisms/SqlPlaygroundView/SqlPlaygroundView.tsx) y [`SchemaTableItem.tsx`](../apps/web/src/components/molecules/SchemaTableItem/SchemaTableItem.tsx): soporte **multi-pestaña** persistente (`qurio_playground_tabs_v1`, hasta 6 pestañas), previsualización de tabla en nueva pestaña en 1 clic (`SELECT * FROM ... LIMIT 50;`) y pestaña de **Historial** integrada.
  3. **Diagrama Entidad-Relación Interactivo (Slice 3):**
     * [`schemaGraph.ts`](../apps/web/src/lib/schemaGraph.ts) y [`ErDiagramModal.tsx`](../apps/web/src/components/organisms/ErDiagramModal/ErDiagramModal.tsx): visualización interactiva de las `10` tablas canónicas y `9` relaciones FK con conectores SVG curvos, badges `PK`/`FK`, resaltado de relaciones por hover/clic, zoom y salto directo al Playground. Integrado en `SqlPlaygroundView` y en la pestaña `Esquema` de [`ExerciseSpecPanel.tsx`](../apps/web/src/components/organisms/ExerciseSpecPanel/ExerciseSpecPanel.tsx).
  4. **Guías Teóricas por Módulo + Micro-Diagramas Visuales (Slice 4):**
     * [`moduleGuides.ts`](../apps/web/src/lib/moduleGuides.ts), [`SqlTransformDiagram.tsx`](../apps/web/src/components/molecules/SqlTransformDiagram/SqlTransformDiagram.tsx) y [`ModuleGuideModal.tsx`](../apps/web/src/components/organisms/ModuleGuideModal/ModuleGuideModal.tsx): 12 guías teóricas completas (orden lógico en PostgreSQL 16, diagramas `Entrada → Cláusula → Salida`, ejemplos ilustrativos sin spoilers y errores frecuentes), accesibles desde [`TracksView.tsx`](../apps/web/src/components/organisms/TracksView/TracksView.tsx), [`ModuleAccordion.tsx`](../apps/web/src/components/molecules/ModuleAccordion/ModuleAccordion.tsx) y `ExerciseSpecPanel`.
  5. **Referencia Rápida PostgreSQL 16 + Paleta `⌘K` (Slice 5):**
     * [`sqlReference.ts`](../apps/web/src/lib/sqlReference.ts), [`SqlReferenceView.tsx`](../apps/web/src/components/organisms/SqlReferenceView/SqlReferenceView.tsx) (`/reference`) y [`CommandPaletteModal.tsx`](../apps/web/src/components/organisms/CommandPaletteModal/CommandPaletteModal.tsx): catálogo buscable de sintaxis (incluyendo referencia informativa DDL/DML) y búsqueda unificada `⌘K` / `Ctrl+K` sobre retos, guías, tablas y sintaxis.
  6. **OAuth, Fusión Reactiva y Constancias de Finalización (Slice 6):**
     * [`useAuth.tsx`](../apps/web/src/hooks/useAuth.tsx) y [`AuthModal.tsx`](../apps/web/src/components/molecules/AuthModal/AuthModal.tsx): soporte `signInWithOAuth` (GitHub / Google vía Supabase Auth con manejo inline si el proveedor no está activado) y contador `guestSyncCount` para refrescar el progreso oficial tras fusionar retos invitados.
     * [`CertificateModal.tsx`](../apps/web/src/components/organisms/CertificateModal/CertificateModal.tsx) y [`UserProfileView.tsx`](../apps/web/src/components/organisms/UserProfileView/UserProfileView.tsx): sección de Constancias verificables por ruta y currículum global con impresión/PDF (`window.print()`).
* **Verificación:**
  * **Frontend (`vitest run`):** **8 archivos / 43 pruebas aprobadas** en `3.37s` (incluidas 6 pruebas nuevas en `src/tests/uxUpgrade.test.tsx`).
  * **Build de producción (`tsc && vite build`):** **2,288 módulos transformados en `6.52s`**, 0 errores TypeScript (`index` base en `107.79 kB`).
  * **Backend (`test_schema_consistency.py`):** Las 4 comprobaciones estáticas y de sincronización curricular aprobaron (`PASSED`); la 5.ª prueba de ejecución en vivo contra Docker (`test_curriculum_pedagogical_rubric_and_sandbox_determinism`) quedó pendiente de levantar el contenedor local `qurio-postgres-sandbox` (`localhost:5433` rechazó conexión).


---

### Entrada 55: Constancias Verificables PDF/QR, LinkedIn (`/verify/:code`) y Desbloqueo QA Admin

* **Fecha:** 17 de Noviembre de 2026
* **Rama de Trabajo:** `feat/verifiable-certificates-pdf-linkedin` (bifurcada desde `main` tras el merge de Fase 15)
* **Objetivo:** Implementar la emisión, verificación pública (`/verify/:code`), descarga real en PDF vectorial con QR y vinculación directa con LinkedIn (`Add to profile`), así como controles QA desbloqueados estrictamente para cuentas con `app_metadata.role === 'admin'`.
* **Entregables Implementados:**
  1. **Persistencia Supabase (`database/supabase/05_certificates.sql`):**
     * Tabla idempotente `public.user_certificates` con unicidad `UNIQUE (user_id, track_id)` y política RLS `SELECT` para `auth.uid() = user_id`.
  2. **Módulo Backend de Constancias (`apps/api/app/modules/certificates/`):**
     * [`schemas.py`](../apps/api/app/modules/certificates/schemas.py), [`pdf_generator.py`](../apps/api/app/modules/certificates/pdf_generator.py), [`service.py`](../apps/api/app/modules/certificates/service.py) y [`router.py`](../apps/api/app/modules/certificates/router.py) montado en [`main.py`](../apps/api/app/main.py) bajo `/api/v1`.
     * Generación de PDF A4 apaisado con `reportlab` (>= `4.2.0` en [`requirements.txt`](../apps/api/requirements.txt)) y código QR embebido (`QrCodeWidget`), URL oficial `linkedin.com/profile/add`, endpoints públicos `/certificates/{code}` y `/certificates/{code}/pdf`, y soporte `qa_preview` restringido a `app_metadata.role == "admin"`.
  3. **Desbloqueo QA Admin en Backend (`apps/api/app/modules/runner/router.py`):**
     * `reveal_exercise_solution` permite a usuarios con `app_metadata.role == "admin"` revelar la solución oficial sin exigir `failed_attempts >= 2`.
  4. **Frontend: Constancias, Verificación Pública y Botones QA (`apps/web/src/`):**
     * [`types/index.ts`](../apps/web/src/types/index.ts), [`lib/routing.ts`](../apps/web/src/lib/routing.ts) y [`lib/api.ts`](../apps/web/src/lib/api.ts): tipos `CertificateRecord`, ruta pública `/verify/:code` y métodos API (`issueCertificate`, `getMyCertificates`, `verifyCertificate`, `getCertificatePdfUrl`).
     * [`CertificateModal.tsx`](../apps/web/src/components/organisms/CertificateModal/CertificateModal.tsx) y [`CertificateVerifyView.tsx`](../apps/web/src/components/organisms/CertificateVerifyView/CertificateVerifyView.tsx): descarga PDF, botón *Añadir a LinkedIn* con `LinkedInLogo` SVG, copia/apertura de enlace público, insignia `QA Admin Preview` y pantalla pública de validación.
     * [`UserProfileView.tsx`](../apps/web/src/components/organisms/UserProfileView/UserProfileView.tsx), [`TracksView.tsx`](../apps/web/src/components/organisms/TracksView/TracksView.tsx), [`ExerciseSpecPanel.tsx`](../apps/web/src/components/organisms/ExerciseSpecPanel/ExerciseSpecPanel.tsx) y [`App.tsx`](../apps/web/src/App.tsx): botones QA condicionales a `isAdmin` (`Probar Constancia (QA)`, `Probar Certificado (QA)`, `Desbloquear N pistas`, `Revelar Solución (QA)`).
* **Verificación:**
  * **Backend (`pytest apps/api/tests/test_certificates.py apps/api/tests/test_schema_consistency.py -v`):** **8 pruebas aprobadas** (`2.43s`) contra `qurio-postgres-sandbox` conectado (`3` pruebas nuevas de constancias/RBAC Admin + `5` pruebas de consistencia curricular).
  * **Docker (`qurio-api`):** Reconstruido con `reportlab-5.1.0` y validado en vivo vía `GET /api/v1/health` (`{"status":"healthy","sandbox_database":"connected","error":null}`).
  * **Frontend (`vitest run` y `tsc && vite build`):** Suites y build de producción verificados tras la implementación en `apps/web/src/tests/uxUpgrade.test.tsx`.


---

### Entrada 56: Rediseño Visual *Terminal Glow Minimal* para Constancias Web y PDF

* **Fecha:** 17 de Noviembre de 2026
* **Rama de Trabajo:** `feat/verifiable-certificates-pdf-linkedin`
* **Objetivo:** Alinear tanto la vista modal / pública (`/verify/:code`) como el documento PDF descargable con la referencia oficial de diseño en [`docs/constancias/`](constancias/screen.png) (*Terminal Glow Minimal*).
* **Entregables Implementados:**
  1. **Componente Compartido [`CertificateShowcase.tsx`](../apps/web/src/components/organisms/CertificateModal/CertificateShowcase.tsx):**
     * Cabecera con breadcrumbs, badges `EMITIDO OFICIALMENTE` / `QA ADMIN PREVIEW`, `INMUTABLE • SHA-256`, chip `ID: {verification_code}` y barra de acciones (`Copiar Enlace`, `Imprimir`, `Añadir a LinkedIn`, `Descargar PDF`).
     * Lienzo heroico `#080d1d` con retícula relacional punteada SVG, luminiscencia radial indigo/cyan, rosetones técnicos en las 4 esquinas, isotipo Qurio, nombre del titular con subrayado gradiente, 4 tarjetas de métricas auditadas, firmas vectoriales con sello holográfico orbital `QURIO VERIFIED` + QR SVG (`/certificates/{code}/qr.svg`) y pie criptográfico `HASH SHA-256`.
     * Bloque inferior de **Habilidades Técnicas Validadas**, **Validación Pública** y barra de portafolio (`Copiar Badge HTML` y `Publicar en X`).
     * Reutilizado de forma unificada en [`CertificateModal.tsx`](../apps/web/src/components/organisms/CertificateModal/CertificateModal.tsx) y [`CertificateVerifyView.tsx`](../apps/web/src/components/organisms/CertificateVerifyView/CertificateVerifyView.tsx).
  2. **PDF Vectorial Oscuro & QR SVG ([`pdf_generator.py`](../apps/api/app/modules/certificates/pdf_generator.py), [`service.py`](../apps/api/app/modules/certificates/service.py), [`router.py`](../apps/api/app/modules/certificates/router.py)):**
     * PDF A4 apaisado rediseñado con lienzo `#080D1D`, retícula técnica punteada, corner brackets, 4 métricas, firmas vectoriales Bézier, sello orbital con `QrCodeWidget` escaneable real sobre placa de alto contraste y hash `SHA-256` determinístico.
     * Nuevo endpoint público `GET /api/v1/certificates/{verification_code}/qr.svg` usando `reportlab.graphics.renderSVG`.


---

### Entrada 57: Rediseño Bento del Perfil de Usuario (`qurio_perfil_de_usuario`), Heatmap 52 Semanas y Edición CLS

* **Fecha:** 17 de Noviembre de 2026
* **Rama de Trabajo:** `feat/profile-bento-redesign` (bifurcada desde `main`)
* **Objetivo:** Adoptar el layout Bento del diseño [`qurio_perfil_de_usuario/code.html`](stitch_qurio_interactive_sql_platform/stitch_qurio_interactive_sql_platform/qurio_perfil_de_usuario/code.html) manteniendo compatibilidad total con temas claro/oscuro, reglas Atomic Design Pragmático y métricas 100% reales (cero datos ficticios).
* **Entregables Implementados:**
  1. **Capa de Persistencia y Seguridad CLS ([`types/index.ts`](../apps/web/src/types/index.ts), [`persistence.ts`](../apps/web/src/lib/persistence.ts), [`useAuth.tsx`](../apps/web/src/hooks/useAuth.tsx)):**
     * Corrección de `updateProfile` para enviar a Supabase únicamente columnas con permiso `UPDATE` para `authenticated` (`display_name`, `avatar_url`, `bio`, `updated_at`), evitando bloqueos CLS sobre `username`.
     * Ampliación de `getUserDailyActivity` a **365 días** (`daysWindow = 365`) y nuevo `getUserAttemptStats` sobre `exercise_attempts` (`PASSED`, `<50ms`, `hints_used == 0`).
  2. **Nuevas Moléculas Atomic Design (`apps/web/src/components/molecules/`):**
     * [`EditProfileModal.tsx`](../apps/web/src/components/molecules/EditProfileModal/EditProfileModal.tsx): edición validada inline de nombre visible, bio profesional y URL de avatar con `@username` de solo lectura.
     * [`ProfileBadgesShowcase.tsx`](../apps/web/src/components/molecules/ProfileBadgesShowcase/ProfileBadgesShowcase.tsx): vitrina de 6 insignias destacadas con enlace a `/achievements`.
     * [`ProfilePrecisionCard.tsx`](../apps/web/src/components/molecules/ProfilePrecisionCard/ProfilePrecisionCard.tsx): porcentaje de éxito `PASSED`, velocidad `<50ms` y resolución sin pistas con grado calculado.
     * [`QueryHistoryModal.tsx`](../apps/web/src/components/molecules/QueryHistoryModal/QueryHistoryModal.tsx): componente compartido `QueryHistoryRow` + modal buscable con filtro `Todas / Solo Exitosas` y paginación real de 10 en servidor (`getUserAttemptsPage` con `.range()`).
  3. **Regla Permanente de Ingeniería ([`critical-sparring.md`](../.agents/rules/critical-sparring.md) & [`AGENTS.md`](../AGENTS.md)):**
     * Formalización de criterio técnico crítico (cero complacencia) antes de implementar sugerencias de diseño o arquitectura.
  4. **Rediseño de [`UserProfileView.tsx`](../apps/web/src/components/organisms/UserProfileView/UserProfileView.tsx) y Conexión en [`App.tsx`](../apps/web/src/App.tsx):**
     * Banner heroico Bento + 4 KPIs reales + grid `8/4` (mapa de calor anual **52 semanas**, rutas en progreso con salto directo a `Continuar`/`Ver Constancia`, historial compacto **Top 5** con acceso a historial completo, insignias, precisión SQL y sección `#cert-section` con tarjetas emitidas, descarga PDF y botones **QA Admin**).
* **Verificación:**
  * **Frontend (`npm.cmd test`):** **8 archivos / 47 pruebas aprobadas** en `3.04s` (incluyendo prueba de heatmap de 364 celdas, métricas de precisión y validación inline de `EditProfileModal` en [`uxUpgrade.test.tsx`](../apps/web/src/tests/uxUpgrade.test.tsx)).

---

### Entrada 58: Auditoría Estática Exhaustiva y Refactorización Modular de `App.tsx` (H01–H13)

* **Fecha:** 17 de Noviembre de 2026
* **Rama de Trabajo:** `refactor/app-modularization` (creada tras fusionar `feat/profile-bento-redesign` en `main`)
* **Objetivo:** Resolver los 13 hallazgos técnicos (`H01`–`H13`) documentados en [`docs/audits/QURIO_APP_TSX_AUDIT_AND_REFACTOR_PLAN.md`](audits/QURIO_APP_TSX_AUDIT_AND_REFACTOR_PLAN.md), eliminando el antipatrón *God Component* de `App.tsx` (reducción de `1,795` a `476` líneas) bajo cumplimiento estricto de Atomic Design Pragmático (Regla 1.3) sin romper ningún contrato ni prueba existente.
* **Entregables Implementados:**
  1. **Hooks de Dominio Desacoplados (`apps/web/src/hooks/`):**
     * [`useAppRouter.ts`](../apps/web/src/hooks/useAppRouter.ts): encapsula el enrutamiento con `History API`, `popstate`, sincronización reactiva de `document.title` (`useDocumentTitle`) y detección estructurada de parámetros de autenticación mediante `URLSearchParams` en lugar de coincidencias frágiles `.includes()` (`H04`, `H08`, `H09`).
     * [`useCurriculumState.ts`](../apps/web/src/hooks/useCurriculumState.ts): separa la descarga única del catálogo en montaje (`[]`) de la hidratación asíncrona de progreso protegida con `Promise.allSettled`, `try/catch/finally` y bandera de cancelación (`H02`, `H03`), eliminando efectos secundarios impuros dentro de `setAuthoritativeCompletedIds` (`H05`) y condiciones de carrera entre el historial local y remoto (`H11`).
     * [`useExerciseWorkspace.ts`](../apps/web/src/hooks/useExerciseWorkspace.ts): gestiona el ciclo de vida del reto activo, pistas, borradores, revelación de soluciones y ejecución/evaluación SQL, estabilizando `handleExecuteSolution` y `handleRunExerciseTrial` mediante `useRef` para evitar recreaciones en cada pulsación de tecla en Monaco Editor e incluyendo `isAdmin` en las dependencias de `handleConfirmRevealSolution` (`H04`, `H08`, `H10`).
  2. **Nuevos Organismos Atomic Design (`apps/web/src/components/organisms/`):**
     * [`DashboardHomeView.tsx`](../apps/web/src/components/organisms/DashboardHomeView/DashboardHomeView.tsx): extrae la vista principal del Dashboard (`H01`) y corrige la navegación hacia `/tracks` (`H08`).
     * [`DesignSystemShowcase.tsx`](../apps/web/src/components/organisms/DesignSystemShowcase/DesignSystemShowcase.tsx): aísla el escaparate de átomos/moléculas y su estado local de validación en un chunk independiente cargado con `React.lazy` (`3.45 kB`), sacándolo del flujo principal de producción (`H13`).
     * [`ExerciseHeaderBar.tsx`](../apps/web/src/components/organisms/ExerciseHeaderBar/ExerciseHeaderBar.tsx): extrae la barra superior de la estación de trabajo del IDE (`H01`).
  3. **Orquestador Limpio y Modales Globales Unificados ([`App.tsx`](../apps/web/src/App.tsx)):**
     * Reordenamiento de todas las sentencias `import` en la cabecera del módulo (`H12`), desacoplamiento de errores de constancias respecto a `resultError` del IDE (`H07`) y montaje unificado de modales globales (`AuthModal`, `GuestTrialCompleteModal`, `CommandPaletteModal`, `ModuleGuideModal`, `CertificateModal`, `MethodologyModal`) en el fragmento raíz para habilitar `⌘K` también dentro de la vista de ejercicios (`H06`).
* **Verificación:**
  * **Frontend (`npm.cmd --prefix apps/web test`):** **8 archivos / 49 pruebas aprobadas** en `3.67s` (incluyendo `admin.test.ts` sobre `<App />` y la nueva prueba de `DashboardHomeView` y `DesignSystemShowcase` en `uxUpgrade.test.tsx`).
  * **Build de producción (`npm.cmd --prefix apps/web run build`):** **2,300 módulos transformados limpiamente (0 errores TypeScript)** en `6.56s`, generando el chunk independiente `DesignSystemShowcase`.

---

### Entrada 59: Aislamiento de Historial en Cuentas Nuevas, Proxy LAN en Vite y Eliminación Segura de Cuentas de Prueba

* **Fecha:** 18 de Noviembre de 2026
* **Rama de Trabajo:** `main`
* **Objetivo:**
  1. Evitar que cuentas nuevas autenticadas hereden historial local de `localStorage` o datos de ejemplo (`DEFAULT_QUERY_HISTORY`) en su perfil.
  2. Resolver errores `Failed to fetch` al acceder desde IPs de red local (ej. `http://172.18.96.95:5173/`) hacia la API FastAPI.
  3. Habilitar la eliminación definitiva de cuentas de prueba desde `[Usuarios]` en Qurio Admin bajo guardias estrictas de seguridad.
* **Entregables Implementados:**
  1. **Aislamiento de Historial y Métricas de Perfil ([`useCurriculumState.ts`](../apps/web/src/hooks/useCurriculumState.ts), [`api.ts`](../apps/web/src/lib/api.ts), [`UserProfileView.tsx`](../apps/web/src/components/organisms/UserProfileView/UserProfileView.tsx)):**
     * `useCurriculumState` asigna `setQueryHistory(histRes.value ?? [])` sin omitir arreglos vacíos en cuentas nuevas.
     * `api.getQueryHistory()` retorna `[]` cuando no existen registros reales en `localStorage`.
     * `UserProfileView` evita el fallback de métricas hacia `history.length` cuando `isCloudAuth === true`.
  2. **Proxy de Desarrollo para Acceso en Red ([`vite.config.ts`](../apps/web/vite.config.ts), [`apiBase.ts`](../apps/web/src/lib/apiBase.ts), [`adminApi.ts`](../apps/web/src/lib/adminApi.ts)):**
     * Añadido proxy `/api` $\to$ `http://127.0.0.1:8000` en Vite y helper compartido `resolveApiBaseUrl()` para operar en el mismo origen durante `vite dev` sin bloqueos CORS ni referencias a `localhost` desde otros dispositivos.
  3. **Eliminación Segura de Cuentas de Prueba (`DELETE /api/v1/admin/users/{user_id}`):**
     * **Backend ([`schemas.py`](../apps/api/app/modules/admin/schemas.py), [`service.py`](../apps/api/app/modules/admin/service.py), [`router.py`](../apps/api/app/modules/admin/router.py)):** Endpoint protegido por `require_admin` que bloquea auto-eliminación (`400`), bloquea eliminar cuentas con rol `admin` (`400`), registra auditoría en log y ejecuta `DELETE` en Supabase Auth Admin.
     * **Frontend ([`UserModerationDrawer.tsx`](../apps/web/src/components/molecules/UserModerationDrawer/UserModerationDrawer.tsx), [`AdminUsersPanel.tsx`](../apps/web/src/components/organisms/AdminUsersPanel/AdminUsersPanel.tsx), [`AdminDashboardView.tsx`](../apps/web/src/components/organisms/AdminDashboardView/AdminDashboardView.tsx)):** Confirmación de alta fricción que exige escribir el correo o identificador exacto de la cuenta antes de habilitar el borrado.
* **Verificación:**
  * **Backend (`pytest apps/api/tests/test_admin.py -k "delete_user_account or moderation" -v`):** **3/3 pruebas aprobadas** en `4.32s`.
  * **Frontend (`npm.cmd --prefix apps/web test`):** **8 archivos / 49 pruebas aprobadas** en `4.90s`.
  * **Build (`npm.cmd --prefix apps/web run build`):** `tsc && vite build` limpio (**2,301 módulos**, 0 errores) en `8.15s`.

---

### Entrada 60: Motor Léxico SQL por Sentencia/Scope en Monaco y DataGrid Redimensionable en Playground

* **Fecha:** 18 de Noviembre de 2026
* **Rama de Trabajo:** `main`
* **Objetivo:** Corregir la contaminación de sugerencias y cruce de alias entre sentencias en Monaco Editor, habilitar la ejecución de la sentencia bajo el cursor en Laboratorio SQL y dotar de divisor arrastrable al DataGrid de `SqlPlaygroundView`.
* **Entregables Implementados:**
  1. **Motor Léxico SQL por Sentencia y Scope ([`sqlCompleter.ts`](../apps/web/src/components/organisms/MonacoEditorPanel/sqlCompleter.ts)):**
     * Segmentación por `;` respetando cadenas (`'...'`), identificadores (`"..."`) y comentarios (`--`, `/* ... */`).
     * Aislamiento de alias por scope de paréntesis/subconsulta (`maskUnrelatedParentheses`), detección de CTEs (`WITH ... AS (...)`) con sus columnas proyectadas y filtrado consciente de cláusula (`FROM_JOIN` vs `EXPRESSION`).
  2. **Ejecución de Sentencia Activa ([`MonacoEditorPanel.tsx`](../apps/web/src/components/organisms/MonacoEditorPanel/MonacoEditorPanel.tsx)):**
     * Soporte `executeActiveStatement` en Playground para ejecutar la selección o únicamente la sentencia bajo el cursor en scripts multi-consulta.
  3. **Divisor Redimensionable Compartido ([`useResizableSplit.ts`](../apps/web/src/hooks/useResizableSplit.ts), [`SplitResizeHandle.tsx`](../apps/web/src/components/atoms/SplitResizeHandle/SplitResizeHandle.tsx), [`WorkspaceLayout.tsx`](../apps/web/src/components/templates/WorkspaceLayout/WorkspaceLayout.tsx), [`SqlPlaygroundView.tsx`](../apps/web/src/components/organisms/SqlPlaygroundView/SqlPlaygroundView.tsx)):**
     * Lógica y átomo de divisor horizontal arrastrable reutilizados entre Ejercicios y Laboratorio SQL (`qurio_playground_results_pct`).
* **Verificación:**
  * **Frontend (`npm.cmd --prefix apps/web test`):** **9 archivos / 55 pruebas aprobadas** en `5.41s` (incluidas 6 pruebas nuevas en [`sqlCompleter.test.ts`](../apps/web/src/tests/sqlCompleter.test.ts)).
  * **Build (`npm.cmd --prefix apps/web run build`):** `tsc && vite build` limpio (**2,303 módulos**, 0 errores) en `9.61s`.

---

### Entrada 61: Fase 18 — Ruta 4: Ingeniería y Manipulación de Datos (DML & DDL) y Sandbox Transaccional Efímero en `pg_temp`

* **Fecha:** 18 de Noviembre de 2026
* **Rama de Trabajo:** `feat/track-4-dml-ddl-engineering`
* **Objetivo:** Implementar una nueva ruta formativa completa basada en manipulación (DML: `INSERT`, `UPDATE`, `DELETE`, `RETURNING`) y definición de esquemas e índices (DDL: `CREATE TABLE`, `ALTER TABLE`, `DROP TABLE`, `CREATE/DROP INDEX`), garantizando aislamiento transaccional total en el sandbox Docker (`512MB RAM`) sin contaminar ni bloquear `public.*`.
* **Entregables Implementados:**
  1. **Especificación y Gobernanza (`interview-me` $\to$ `spec-driven-development` $\to$ `planning-and-task-breakdown`):**
     * [`docs/intent/ruta-4-dml-ddl.md`](intent/ruta-4-dml-ddl.md): Declaración de intención confirmada.
     * [`docs/SPEC-ruta-4-dml-ddl.md`](SPEC-ruta-4-dml-ddl.md): Especificación técnica de seguridad AST, aislamiento `pg_temp` y catálogo de 16 retos.
  2. **Aislamiento Transaccional Efímero en `pg_temp` y Defensa en Profundidad AST ([`init.sql`](../database/sandbox/init.sql), [`schemas.py`](../apps/api/app/modules/runner/schemas.py), [`security.py`](../apps/api/app/modules/runner/security.py), [`service.py`](../apps/api/app/modules/runner/service.py), [`evaluator.py`](../apps/api/app/modules/runner/evaluator.py), [`router.py`](../apps/api/app/modules/runner/router.py)):**
     * Concesión de permiso `TEMP` sobre `ecommerce_sandbox` a `readonly_student` manteniendo `public.*` 100% libre de permisos de escritura o DDL.
     * Validación AST contextual por `ExecutionMode` (`read_only`, `dml`, `ddl`) con bloqueo permanente de `COPY`, `GRANT`, `REVOKE`, `CREATE FUNCTION`, `CREATE EXTENSION`, `CREATE ROLE`, funciones peligrosas (`pg_sleep`, `dblink`, `pg_read_file`) y sentencias múltiples (`;`).
     * Clonación efímera de las 10 tablas canónicas y secuencias reiniciadas dentro de `pg_temp` por transacción (`SET LOCAL transaction_read_only = off`, `lock_timeout = '500ms'`, `work_mem = '16MB'`), ejecución de `verification_query` post-mutación (o proyección directa de `RETURNING`) y `ROLLBACK` incondicional.
     * Inspector AST pedagógico en `evaluator.py` que verifica la raíz DML/DDL exigida (`INSERT`, `UPDATE`, `DELETE`, `CREATE`, `ALTER`, `DROP`), la presencia de `RETURNING` y `UNIQUE` en índices únicos.
  3. **Currículo de la Ruta 4 y Sincronía Triple ([`seed_data.py`](../apps/api/app/modules/curriculum/seed_data.py), [`fallbackCurriculum.ts`](../apps/web/src/lib/fallbackCurriculum.ts), [`02_seed_curriculum.sql`](../database/supabase/02_seed_curriculum.sql), [`sync_supabase_curriculum.py`](../apps/api/sync_supabase_curriculum.py)):**
     * 16 nuevos ejercicios (`sort_order` 61..76, pasando de 60 a **76 retos** y **228 pistas** en 3 niveles) distribuidos en 4 módulos: **Módulo 13 (`INSERT`)**, **Módulo 14 (`UPDATE` y `DELETE`)**, **Módulo 15 (`CREATE`, `ALTER` y `DROP TABLE`)** y **Módulo 16 (`CREATE` y `DROP INDEX`)**.
  4. **Integración Frontend, Guías Modulares, Autocompletado y Constancias ([`api.ts`](../apps/web/src/lib/api.ts), [`useExerciseWorkspace.ts`](../apps/web/src/hooks/useExerciseWorkspace.ts), [`moduleGuides.ts`](../apps/web/src/lib/moduleGuides.ts), [`sqlCompleter.ts`](../apps/web/src/components/organisms/MonacoEditorPanel/sqlCompleter.ts), [`certificates/service.py`](../apps/api/app/modules/certificates/service.py), [`CertificateShowcase.tsx`](../apps/web/src/components/organisms/CertificateModal/CertificateShowcase.tsx)):**
     * Soporte de `exercise_id` en el botón **"Probar Consulta"** para previsualizar mutaciones en `pg_temp` sin otorgar XP.
     * 4 nuevas guías teóricas interactivas con diagramas `SqlTransformDiagram` (total 16 guías), snippets DML/DDL en Monaco y emisión de constancia verificable PDF/QR para `data-manipulation-ddl`.
  5. **Mapa Curricular Interactivo (16 Módulos), Grid Bento 2×2 y Contexto Integral de 4 Rutas ([`TracksView.tsx`](../apps/web/src/components/organisms/TracksView/TracksView.tsx), [`TrackCard.tsx`](../apps/web/src/components/molecules/TrackCard/TrackCard.tsx), [`LearningRoadmapMap.tsx`](../apps/web/src/components/organisms/LearningRoadmapMap/LearningRoadmapMap.tsx), [`UserProfileView.tsx`](../apps/web/src/components/organisms/UserProfileView/UserProfileView.tsx), [`sqlReference.ts`](../apps/web/src/lib/sqlReference.ts), [`MethodologyModal.tsx`](../apps/web/src/components/molecules/MethodologyModal/MethodologyModal.tsx), [`PedagogyPillarsCard.tsx`](../apps/web/src/components/molecules/PedagogyPillarsCard/PedagogyPillarsCard.tsx)):**
     * Reorganización del grid de rutas en `TracksView` de 3 columnas (3+1 huérfana) a una cuadrícula simétrica **Bento 2×2** (`grid-cols-1 md:grid-cols-2 gap-5`) con variantes cromáticas y horas reales (`7h`, `9h`, `14h`, `12h`).
     * Expansión de `SKILL_META` y `SKILL_ZONES` en `LearningRoadmapMap` para incluir la **Etapa 4 • Ingeniería y Manipulación de Datos** con topología en diamante (`M12 → M13 → [M14, M15] → M16`) y vista de 4 etapas en `xl:grid-cols-4`.
     * Actualización del logro `master-sql` (*Ingeniero Relacional*) a **76 ejercicios (4 rutas)**, vinculación de términos DDL/DML en `sqlReference.ts` a los Módulos 14–16 y actualización de contadores globales (`76 retos`, `4 rutas`, `228 pistas`) en perfil y metodología.
  6. **Expansión del Sistema de Logros (14 Medallas), Terminología "Plan de Estudios" y Resaltado Léxico DML/DDL ([`api.ts`](../apps/web/src/lib/api.ts), [`AchievementCard.tsx`](../apps/web/src/components/molecules/AchievementCard/AchievementCard.tsx), [`format.tsx`](../apps/web/src/lib/format.tsx), [`UserProfileView.tsx`](../apps/web/src/components/organisms/UserProfileView/UserProfileView.tsx)):**
     * Ampliación de `ACHIEVEMENTS_CATALOG` de 8 a **14 logros** incorporando `cte-architect`, `dml-operator`, `ddl-designer`, `index-tuner`, `quarter-master` (20 retos) y `halfway-engineer` (40 retos).
     * Corrección de `evaluateUserAchievements` para evaluar los rangos canónicos de UUIDs (`e0000000-...-000000000025`..`0076`) además de los tokens de prueba.
     * Reemplazo integral del término visible `"currículum"` por **"Plan de Estudios"** (incluida la constancia global `"Plan de Estudios Completo — SQL Engineering"`), manteniendo el identificador interno `'global-curriculum'`.
     * Ampliación de `formatSqlProse` y `highlightSqlBlock` en `format.tsx` para resaltar palabras reservadas DML/DDL sueltas y compuestas (`DELETE`, `UNIQUE`, `INDEX`, `RETURNING`, `CASCADE`, `CHECK`, `ON CONFLICT`, `CREATE UNIQUE INDEX`, tipos SQL).
* **Verificación:**
  * **Consistencia Curricular y Sandbox (`pytest apps/api/tests/test_schema_consistency.py -v`):** **5/5 pruebas aprobadas** (76 retos ejecutados en PostgreSQL 16 Sandbox devolviendo `1..20` filas con 0 mutaciones en `public.*`).
  * **Seguridad AST, Evaluador e Integración (`pytest apps/api/tests/test_security.py apps/api/tests/test_evaluator.py apps/api/tests/test_integration.py -v`):** **64/64 pruebas aprobadas**.
  * **Frontend (`npm.cmd --prefix apps/web test -- --run`):** **9 archivos / 58 pruebas aprobadas** en `3.47s`.
  * **Build de producción (`npm.cmd --prefix apps/web run build`):** `tsc && vite build` limpio (**2,303 módulos**, 0 errores TypeScript).

---

### Entrada 62: Celebración de Cierre de Módulo y Transiciones Explícitas en el Workspace

* **Fecha:** 19 de Noviembre de 2026
* **Rama de Trabajo:** `feat/module-completion-celebration` (bifurcada desde `main` tras fusionar `fix/humanize-platform-copy`)
* **Objetivo:** Dar cierre cognitivo al terminar todos los retos de un módulo (o una ruta completa) dentro del workspace sin sacar al usuario a páginas intermedias y evitar saltos silenciosos entre módulos o reinicios al inicio del temario.
* **Entregables Implementados:**
  1. **Detección Pura de Cierre de Módulo y Transiciones ([`progress.ts`](../apps/web/src/lib/progress.ts)):**
     * `evaluateModuleCompletion`: verifica que todos los retos del `module_id` queden resueltos por primera vez (soporta resolución no lineal), omite re-ejecuciones y modo invitado, calcula XP del módulo/avance de ruta, detecta cierre completo de ruta (`isTrackCompleted`) y resuelve el siguiente módulo pendiente.
     * `getNextExerciseTransition`: calcula etiquetas contextuales (`Siguiente Reto`, `Siguiente Módulo`, `Siguiente Ruta`, `Ver rutas`) evitando el bucle silencioso al índice `0` al finalizar el último ejercicio del catálogo.
  2. **Molécula `ModuleCompletedModal` ([`ModuleCompletedModal.tsx`](../apps/web/src/components/molecules/ModuleCompletedModal/ModuleCompletedModal.tsx)):**
     * Modal accesible (`Escape`, clic en backdrop, tokens *Terminal Glow Minimal*) que reemplaza al antiguo `SuccessModal` sin usar, mostrando progreso del módulo, porcentaje de ruta, XP acumulado y vista previa del siguiente módulo o acceso a constancias al cerrar una ruta.
  3. **Integración en Workspace y Banner de Resultados ([`useExerciseWorkspace.ts`](../apps/web/src/hooks/useExerciseWorkspace.ts), [`DataGridResults.tsx`](../apps/web/src/components/organisms/DataGridResults/DataGridResults.tsx), [`App.tsx`](../apps/web/src/App.tsx)):**
     * Captura del estado previo de completados antes de registrar la entrega aprobada y etiqueta dinámica en el botón del banner inline.
  4. **Previsualización QA en Tarjetas de Ruta para Administradores ([`TrackCard.tsx`](../apps/web/src/components/molecules/TrackCard/TrackCard.tsx), [`TracksView.tsx`](../apps/web/src/components/organisms/TracksView/TracksView.tsx), [`progress.ts`](../apps/web/src/lib/progress.ts)):**
     * Botón `Probar modal (QA)` visible únicamente cuando `isAdmin` es `true`, respaldado por `buildAdminModuleCompletionPreview` que reutiliza `evaluateModuleCompletion`.
* **Verificación:**
  * **Frontend (`npm.cmd --prefix apps/web test`):** **9 archivos / 67 pruebas aprobadas** (incluyendo pruebas unitarias en [`progress.test.ts`](../apps/web/src/lib/__tests__/progress.test.ts) y pruebas UI en [`uxUpgrade.test.tsx`](../apps/web/src/tests/uxUpgrade.test.tsx)).
  * **Build de producción (`npm.cmd --prefix apps/web run build`):** `tsc && vite build` limpio (0 errores TypeScript).

---

### Entrada 63: Actualización de Imagen de Perfil con Supabase Storage y Normalización Raster

* **Fecha:** 19 de Noviembre de 2026
* **Rama de Trabajo:** `feat/profile-avatar-upload`
* **Objetivo:** Permitir que los estudiantes autenticados suban, previsualicen y eliminen su foto de perfil directamente hacia Supabase Storage, eliminando la entrada insegura de URLs externas arbitrarias y restaurando el avatar del proveedor OAuth al quitar la foto personalizada.
* **Entregables Implementados:**
  1. **Infraestructura Supabase Storage ([`07_avatar_storage.sql`](../database/supabase/07_avatar_storage.sql)):**
     * Creación idempotente del bucket `avatars` (`public = true`, límite `2 MiB`, allowlist estricto `image/jpeg`, `image/png`, `image/webp` excluyendo `image/svg+xml` para prevenir Stored XSS).
     * Políticas RLS sobre `storage.objects` restringiendo `INSERT`, `UPDATE` y `DELETE` al prefijo `auth.uid()::text` y nombres deterministas `avatar.webp` / `avatar.png`.
  2. **Procesamiento de Imagen, Persistencia y Estado Auth ([`avatar.ts`](../apps/web/src/lib/avatar.ts), [`persistence.ts`](../apps/web/src/lib/persistence.ts), [`useAuth.tsx`](../apps/web/src/hooks/useAuth.tsx), [`types/index.ts`](../apps/web/src/types/index.ts)):**
     * Validación de tipo/tamaño (`<= 5 MB` de entrada), recorte cuadrado centrado `256×256` y re-codificación en `<canvas>` a `image/webp` (eliminando metadatos EXIF).
     * `uploadUserAvatar` (ruta fija con `upsert: true` + `?v=${Date.now()}` para evitar huérfanos y caché obsoleto) y `removeUserAvatar`.
     * Corrección en `persistence.updateProfile` para persistir en `localStorage` únicamente tras éxito en Supabase, evitando estado divergente ante errores RLS/red.
     * Exposición de `providerAvatarUrl` en `useAuth` y resolución automática al avatar de Google/GitHub (o DiceBear si no existe proveedor) cuando `avatar_url` se limpia a `null`.
  3. **Atomic Design Pragmático ([`UserAvatar.tsx`](../apps/web/src/components/atoms/UserAvatar/UserAvatar.tsx), [`AvatarUploader.tsx`](../apps/web/src/components/molecules/AvatarUploader/AvatarUploader.tsx), [`EditProfileModal.tsx`](../apps/web/src/components/molecules/EditProfileModal/EditProfileModal.tsx), [`UserProfileView.tsx`](../apps/web/src/components/organisms/UserProfileView/UserProfileView.tsx), [`TopHeader.tsx`](../apps/web/src/components/organisms/TopHeader/TopHeader.tsx), [`SidebarNav.tsx`](../apps/web/src/components/organisms/SidebarNav/SidebarNav.tsx), [`ExerciseHeaderBar.tsx`](../apps/web/src/components/organisms/ExerciseHeaderBar/ExerciseHeaderBar.tsx)):**
     * Unificación de avatares con `UserAvatar` y fallback automático `onError`.
     * Eliminación del input de URL externa en `EditProfileModal` y reemplazo por `AvatarUploader` con drag-and-drop, previsualización en vivo, errores inline (`role="alert"`), botón *Quitar foto* y bloqueo informativo en modo local.
* **Verificación:**
  * **Frontend (`npm.cmd --prefix apps/web test -- --run`):** **10 archivos / 76 pruebas aprobadas** (incluyendo [`avatar.test.ts`](../apps/web/src/lib/__tests__/avatar.test.ts), [`persistence.test.ts`](../apps/web/src/lib/__tests__/persistence.test.ts) y [`uxUpgrade.test.tsx`](../apps/web/src/tests/uxUpgrade.test.tsx)).
  * **Build de producción (`npm.cmd --prefix apps/web run build`):** `tsc && vite build` limpio (**2,306 módulos**, 0 errores TypeScript).

---

### Entrada 64: Auditoría Curricular Integral, Cierre de Deuda Educativa y Expansión a 80 Retos (PostgreSQL 16)

* **Fecha:** 19 de Noviembre de 2026
* **Rama de Trabajo:** `feat/curriculum-audit-80-exercises`
* **Objetivo:** Auditar y corregir todas las desalineaciones entre micro-teoría (`concept`) y consignas en el catálogo de ejercicios, subsanar anomalías del dataset semilla (`ecommerce_seed.sql`) que provocaban falsos positivos o impedían practicar lógica trivalente en tablas simples, cerrar los saltos cognitivos detectados en la progresión e incorporar 4 nuevos ejercicios (`76 → 80 retos`) para cubrir vacíos curriculares reales.
* **Entregables Implementados:**
  1. **Informe de Auditoría Curricular y Deuda Educativa ([`AUDITORIA_CURRICULAR_Y_DEUDA_EDUCATIVA.md`](pedagogia/AUDITORIA_CURRICULAR_Y_DEUDA_EDUCATIVA.md)):**
     * Diagnóstico completo de los 6 bloques `concept` desalineados (`#22/004`, `#27/034`, `#28/035`, `#32/036`, `#36/014`, `#38/040`), los 7 saltos cognitivos en explicaciones previas, las violaciones de anti-spoilers (`#31/013`, `#76/076`), las muestras `SAMPLE_TABLES` y el diseño de los 4 nuevos ejercicios.
  2. **Calibración del Dataset Semilla del Sandbox ([`ecommerce_seed.sql`](../database/sandbox/ecommerce_seed.sql)):**
     * Asignación de `telefono = NULL` en `proveedor_id = 5` (`Peripheral Craft`) para introducir un valor `NULL` nativo en el esquema sin afectar retos existentes y habilitar el filtrado `IS NULL` en tabla individual.
     * Actualización de `pago_id = 10` (`factura_id = 212`) a `estado_pago = 'rechazado'`, garantizando que el filtro `WHERE pg.estado_pago = 'aprobado'` del reto `035` sea verdaderamente discriminante en el evaluador semántico sin romper la unicidad ni el determinismo de `036`, `040` ni `074`.
  3. **Incorporación de 4 Nuevos Ejercicios (`76 → 80 Retos` y `240 Pistas`) y Cierre de Saltos Cognitivos ([`seed_data.py`](../apps/api/app/modules/curriculum/seed_data.py), [`fallbackCurriculum.ts`](../apps/web/src/lib/fallbackCurriculum.ts), [`02_seed_curriculum.sql`](../database/supabase/02_seed_curriculum.sql), [`06_humanize_curriculum_copy.sql`](../database/supabase/06_humanize_curriculum_copy.sql), [`moduleGuides.ts`](../apps/web/src/lib/moduleGuides.ts)):**
     * `e0000000-0000-0000-0000-000000000078` (Módulo 2, `sort_order=11`): *Combinación de condiciones con paréntesis (`(OR) + AND`)* — evalúa la precedencia de `AND` sobre `OR`.
     * `e0000000-0000-0000-0000-000000000077` (Módulo 2, `sort_order=12`): *Proveedores sin teléfono registrado (`IS NULL`)* — introduce la lógica trivalente 3VL en tabla simple antes de `LEFT JOIN`.
     * `e0000000-0000-0000-0000-000000000079` (Módulo 4, `sort_order=24`): *Pedidos totales vs. compradores únicos (`COUNT DISTINCT`)* — contrasta `COUNT(*)` frente a `COUNT(DISTINCT cliente_id)`.
     * `e0000000-0000-0000-0000-000000000080` (Módulo 13, `sort_order=68`): *Reposición inteligente de stock (`UPSERT` con `ON CONFLICT`)* — enseña `ON CONFLICT (almacen_id, producto_id) DO UPDATE` con la tabla virtual `EXCLUDED` y `RETURNING`.
     * Realineación de los bloques `concept` en `004`, `034`, `035`, `036`, `014`, `040`, `027`, `028`, `030`, `005`, `012`, `006`, `049` (usando `CROSS JOIN` explícito en lugar de join implícito con coma), `007`, `057`, `060`, `050`, `064`, `067`, `068`, `074`, `075` y `076`.
     * Inclusión de `proveedor_id` en `SAMPLE_TABLE_PRODUCTOS` y alineación de datos de muestra con `ecommerce_seed.sql`.
  4. **Blindaje Anti-Regresión en Suite de Consistencia ([`test_schema_consistency.py`](../apps/api/tests/test_schema_consistency.py)):**
     * Aserción automatizada que verifica la paridad de cláusulas clave (`WHERE`, `HAVING`, `GROUP BY`, `LEFT JOIN`, `CROSS JOIN`, `ON CONFLICT` y conteo de `INNER JOIN`) entre `concept.syntax` y `solution_query` en los 80 ejercicios.
* **Verificación:**
  * **Consistencia Curricular y Sandbox (`pytest apps/api/tests/test_schema_consistency.py -v`):** **5/5 pruebas aprobadas** (80 retos verificados contra PostgreSQL 16 Sandbox).
  * **Frontend (`npm.cmd --prefix apps/web test -- --run`):** **10 archivos / 76 pruebas aprobadas**.

---

### Entrada 65: Glosario SQL Completo, Uniformidad de Logros y Sincronización Global del Contexto (80 Retos)

* **Fecha:** 19 de Noviembre de 2026
* **Rama de Trabajo:** `main`
* **Objetivo:** Alinear el glosario de referencia PostgreSQL 16, corregir el mapeo de desbloqueo de medallas por módulo, actualizar autocompletado y vistas de contexto global a **80 retos / 240 pistas**, sincronizar el catálogo de 14 logros en SQL y actualizar el `README.md` en GitHub.
* **Entregables Implementados:**
  1. **Expansión del Glosario SQL ([`sqlReference.ts`](../apps/web/src/lib/sqlReference.ts), [`SqlReferenceView.tsx`](../apps/web/src/components/organisms/SqlReferenceView/SqlReferenceView.tsx)):**
     * Incorporación de 4 fichas nuevas (`AND / OR / Paréntesis ()`, `COUNT(DISTINCT ...)`, `CROSS JOIN / SELF JOIN`, `ON CONFLICT DO UPDATE (UPSERT)`), actualización de `is-null` hacia el Módulo 2 con ejemplo en tabla única `proveedores`, detalle de `RANK` y `SUM() OVER` en funciones de ventana y etiqueta `DDL & DML` en lugar de `Solo lectura` para la categoría `modelado`.
  2. **Corrección y Uniformidad del Sistema de Logros ([`api.ts`](../apps/web/src/lib/api.ts), [`achievements.test.ts`](../apps/web/src/lib/__tests__/achievements.test.ts), [`02_seed_curriculum.sql`](../database/supabase/02_seed_curriculum.sql)):**
     * **Bug corregido en `evaluateUserAchievements`:** `hasCompletedInModuleRange` evaluaba rangos de `sort_order` (`25..29`, `30..35`, `52..55`, `56..60`) contra el sufijo numérico del UUID (que no coincide con `sort_order`), produciendo falsos positivos/negativos. Se reemplazó por `ACHIEVEMENT_EXERCISE_SETS` con los conjuntos exactos de UUIDs canónicos por módulo (incluyendo `0077` en `null-detective` y `0080` en `dml-operator`).
     * Uniformidad de descripciones en los 14 logros (`20` = 25%, `40` = 50%, `80` = 100%) y sincronización completa de las 14 filas en `public.achievements` dentro de `02_seed_curriculum.sql`.
  3. **Actualización Global de Contexto y Documentación ([`sqlCompleter.ts`](../apps/web/src/components/organisms/MonacoEditorPanel/sqlCompleter.ts), [`LearningRoadmapMap.tsx`](../apps/web/src/components/organisms/LearningRoadmapMap/LearningRoadmapMap.tsx), [`UserProfileView.tsx`](../apps/web/src/components/organisms/UserProfileView/UserProfileView.tsx), [`README.md`](../README.md)):**
     * Snippets y palabras reservadas en Monaco para `CROSS JOIN`, `COUNT(DISTINCT)`, `RANK`, `LAG`, `LEAD`, `ON CONFLICT DO UPDATE`, `ON CONFLICT DO NOTHING` y `EXCLUDED`.
     * Actualización de `SKILL_META` en el mapa curricular, `totalExercises = 80` en perfil y actualización integral de badges, estructura, dataset, glosario y métricas de pruebas en `README.md`.
* **Verificación:**
  * **Frontend (`npm.cmd --prefix apps/web test -- --run`):** **10 archivos / 76 pruebas aprobadas**.
  * **Build de producción (`npm.cmd --prefix apps/web run build`):** `tsc && vite build` limpio (**2,306 módulos**, 0 errores).
  * **Consistencia Curricular (`pytest apps/api/tests/test_schema_consistency.py -v`):** **5/5 pruebas aprobadas** contra PostgreSQL 16 Sandbox.

---

### Entrada 66: Seguimiento de Ruta Activa y Módulo Incompleto en `TracksView` (Opción A)

* **Fecha:** 19 de Noviembre de 2026
* **Rama de Trabajo:** `main`
* **Objetivo:** Corregir el comportamiento por defecto en *Rutas de aprendizaje* (`TracksView`) para que al entrar o regresar desde otra vista muestre la ruta que el usuario está cursando actualmente (en lugar de reiniciar siempre a la Ruta 1), conserve selecciones manuales de tarjeta durante la sesión, las reinicie al avanzar de ruta y abra automáticamente el primer módulo incompleto.
* **Entregables Implementados:**
  1. **Control de Ruta Activa y Memoria de Sesión ([`App.tsx`](../apps/web/src/App.tsx)):**
     * Incorporación del estado `manualSelectedTrackId` derivado junto con `activeTrackId = activeLearningData.activeTrack?.id || tracks[0]?.id || 'sql-foundations'`.
     * Limpieza automática de `manualSelectedTrackId` mediante `useEffect` cuando `activeTrackId` cambia (al hidratarse el progreso desde Supabase o al completar una ruta y avanzar a la siguiente).
     * Paso controlado de `selectedTrackId={selectedTracksViewId}` y `onSelectTrack` hacia `<TracksView />` para preservar selecciones manuales al cambiar entre pantallas.
  2. **Inferencia de Ruta y Primer Módulo Incompleto ([`TracksView.tsx`](../apps/web/src/components/organisms/TracksView/TracksView.tsx), [`ModuleAccordion.tsx`](../apps/web/src/components/molecules/ModuleAccordion/ModuleAccordion.tsx)):**
     * Soporte controlado (`selectedTrackId`, `onSelectTrack`) y fallback autónomo `inferredActiveTrackId` basado en el primer ejercicio pendiente (o la última ruta si todo el catálogo está completado).
     * Cálculo de `defaultOpenModuleId` para abrir por defecto el primer módulo incompleto de la ruta seleccionada, sincronizando el estado abierto de `ModuleAccordion` mediante `useEffect` cuando `defaultOpen` cambia de forma asíncrona.
  3. **Pruebas Unitarias ([`uxUpgrade.test.tsx`](../apps/web/src/tests/uxUpgrade.test.tsx)):**
     * Nuevas pruebas verificando selección automática de la Ruta 2 al completar la Ruta 1, apertura progresiva del primer módulo incompleto (M5 → M6) y persistencia controlada de `selectedTrackId` + `onSelectTrack` entre montajes.
* **Verificación:**
  * **Frontend (`npm.cmd --prefix apps/web test -- --run`):** **10 archivos / 78 pruebas aprobadas**.
  * **Build de producción (`npm.cmd --prefix apps/web run build`):** `tsc && vite build` limpio (**2,306 módulos**, 0 errores).







---

### Entrada 67: Módulo de Entrevistas Técnicas SQL (v1) — Simulador Cronometrado Determinista

* **Fecha:** 27 de Noviembre de 2026
* **Rama de Trabajo:** `feat/technical-interviews-v1`
* **Objetivo:** Implementar la v1 del simulador cronometrado de entrevistas técnicas SQL sobre un esquema SaaS B2B aislado (`interview_saas`), con 3 simulacros por seniority (*Junior* 30m, *Mid* 40m, *Senior* 45m), 9 casos exclusivos, reloj en servidor, auto-cierre al aprobar los 3 retos y reporte post-mortem con calificación simple, tiempo invertido e intentos fallidos.
* **Entregables Implementados:**
  1. **Datos y Aislamiento (`interview_saas` + Supabase):**
     * [`database/sandbox/interview_saas_seed.sql`](../database/sandbox/interview_saas_seed.sql) (6 tablas: `cuentas`, `planes`, `suscripciones`, `facturas_saas`, `eventos_uso`, `tickets_soporte` con solo lectura para `readonly_student`) y montaje en [`docker-compose.yml`](../docker-compose.yml).
     * [`database/supabase/08_technical_interviews.sql`](../database/supabase/08_technical_interviews.sql) (`interview_sessions`, `interview_submissions` y políticas RLS).
     * Soporte `target_schema` con allowlist `{"public", "interview_saas"}` en [`apps/api/app/modules/runner/service.py`](../apps/api/app/modules/runner/service.py).
  2. **Backend (`/api/v1/interviews/*`):**
     * [`apps/api/app/modules/interviews/`](../apps/api/app/modules/interviews/router.py) (`catalog.py`, `schemas.py`, `service.py`, `router.py`) registrado en [`apps/api/app/main.py`](../apps/api/app/main.py).
  3. **Frontend (`/interviews`, Atomic Design Pragmático):**
     * Parametrización de `schemaTables` en [`sqlCompleter.ts`](../apps/web/src/components/organisms/MonacoEditorPanel/sqlCompleter.ts) y [`MonacoEditorPanel.tsx`](../apps/web/src/components/organisms/MonacoEditorPanel/MonacoEditorPanel.tsx).
     * Cliente [`interviewApi.ts`](../apps/web/src/lib/interviewApi.ts), hook [`useInterviewSession.ts`](../apps/web/src/hooks/useInterviewSession.ts), 4 moléculas (`InterviewTemplateCard`, `InterviewTimerBadge`, `InterviewChallengeStepper`, `InterviewHistoryTable`) y 4 organismos (`InterviewsLobbyView`, `InterviewSessionWorkspace`, `InterviewPostMortemView`, `InterviewsView`) integrados en [`App.tsx`](../apps/web/src/App.tsx) con bloqueo de `⌘K` durante sesiones activas.
* **Verificación:**
  * **Backend (`pytest apps/api/tests/test_security.py apps/api/tests/test_interviews.py -v`):** **30 passed, 1 skipped** (prueba en vivo de sandbox omitida por contenedor apagado en `127.0.0.1:5433`).
  * **Frontend (`npm.cmd --prefix apps/web test -- --run`):** **11 archivos / 82 pruebas aprobadas** (incluidas 4 pruebas nuevas en [`interviews.test.tsx`](../apps/web/src/tests/interviews.test.tsx)).
  * **Build (`npm.cmd --prefix apps/web run build`):** `tsc && vite build` limpio (**2,316 módulos**, 0 errores TypeScript).


---

### Entrada 68: Pulido de Movimiento UI (`@starting-style`, Tokens de Easing y Hold-to-Confirm)

* **Fecha:** 8 de Diciembre de 2026
* **Rama de Trabajo:** `feat/ui-motion-polish`
* **Objetivo:** Implementar las 6 oportunidades de animación aprobadas mediante `find-animation-opportunities` y `animate` usando únicamente CSS compuesto (`transform`, `opacity`, `clip-path`, `@starting-style`), sin dependencias externas y con soporte completo de `prefers-reduced-motion: reduce`.
* **Entregables Implementados:**
  1. **Tokens y Utilidades (`apps/web/src/index.css`):** Definición de `--ease-out`, `--ease-in-out`, `--ease-drawer` y clases `.qurio-backdrop-enter`, `.qurio-modal-enter`, `.qurio-celebration-icon`, `.qurio-dropdown-enter`, `.qurio-drawer-right-enter`, `.qurio-accordion-enter`, `.qurio-banner-enter` y `.qurio-hold-fill` con fallback de solo opacidad bajo `prefers-reduced-motion: reduce`.
  2. **Modales, Dropdown, Drawers, Acordeón y Banner:** Cableado en `ModuleCompletedModal`, modales estándar (`AuthModal`, `EditProfileModal`, `CertificateModal`, `RevealSolutionModal`, `GuestTrialCompleteModal`, `MethodologyModal`, `PrivacyModal`, `QueryHistoryModal`, `ErDiagramModal`, `ModuleGuideModal`), `TopHeader`, `UserModerationDrawer`, `AdminDashboardView`, `ModuleAccordion` y `DataGridResults`. Limpieza de `animate-fadeIn` en superficies de alta frecuencia (`CommandPaletteModal`, `DashboardLayout`).
  3. **Hold-to-Confirm (`InterviewSessionWorkspace`):** Reemplazo de confirmación en 2 clics por botón *hold-to-confirm* de `1500ms` con relleno `clip-path` y prueba unitaria en `interviews.test.tsx`.


---

### Entrada 69: Skeleton Loaders en Estados Asíncronos Reales

* **Fecha:** 8 de Diciembre de 2026
* **Rama de Trabajo:** `feat/skeleton-loaders`
* **Objetivo:** Reemplazar los spinners genéricos de carga asíncrona por *skeleton loaders* estructurales con animación compuesta (`opacity`) y soporte de `prefers-reduced-motion: reduce`.
* **Entregables Implementados:**
  1. **Átomo y Utilidad CSS:** `Skeleton` (`apps/web/src/components/atoms/Skeleton/Skeleton.tsx`) y `.qurio-skeleton` (`apps/web/src/index.css`).
  2. **Vistas y Modales Actualizados:** `ViewLoadingFallback` (`App.tsx`), `InterviewsLobbyView`, `DataGridResults`, `QueryHistoryModal` y `CertificateVerifyView`.
  3. **Pruebas:** `apps/web/src/tests/skeleton.test.tsx`.

---

### Entrada 70: Saneamiento Técnico, Suite E2E (19/19) y Sincronización Documental

* **Fecha:** 8 de Diciembre de 2026
* **Rama de Trabajo:** `fix/tech-debt-e2e-and-sync`
* **Objetivo:** Cerrar la deuda técnica registrada: actualizar los selectores desfasados en `pilot_e2e_suite.mjs`, ejecutar en vivo las pruebas de entrevistas contra `interview_saas` en PostgreSQL 16 Docker, sincronizar `docs/BITACORA.md` y actualizar el grafo de conocimiento Graphify.
* **Entregables Implementados:**
  1. **Actualización de `apps/web/e2e/pilot_e2e_suite.mjs`:**
     * `T07`: verificación directa del modal `GuestTrialCompleteModal` (`#trial-complete-title`, `Completaste la prueba inicial`, `Crear cuenta gratis`) con cierre limpio en `finally`.
     * `T08` y `T09`: actualización de textos de `AuthModal` (`Entrar a Qurio` y `Crear cuenta`).
     * `T10`: actualización del botón de ejecución en Playground (`Ejecutar`).
  2. **Verificación en Vivo:**
     * `qurio-postgres-sandbox` levantado en `localhost:5433` con esquemas `public` e `interview_saas`.
     * `test_interviews.py`: **4/4 pruebas aprobadas** (0 omitidas, incluyendo `test_interview_saas_isolation_and_9_solutions_in_sandbox`).
     * `test_schema_consistency.py`: **5/5 pruebas aprobadas** (80 retos deterministas).
     * `npm.cmd --prefix apps/web test -- --run`: **12 archivos / 86 pruebas aprobadas**.
     * `npm.cmd --prefix apps/web run build`: **2,317 módulos**, 0 errores TypeScript.
     * `node apps/web/e2e/pilot_e2e_suite.mjs`: **19/19 comprobaciones pasadas (0 fallidas)**.

---

### Entrada 71: Corrección de Flujo Invitado (3 Retos), Layout de Entrevistas y Conteo de Metodología (80 Retos)

* **Fecha:** 8 de Diciembre de 2026
* **Rama de Trabajo:** `fix/guest-trial-interview-layout-and-copy`
* **Objetivo:** Corregir tres incidencias reportadas en pruebas reales de uso: (1) modo invitado bloqueando antes de completar los 3 retos gratuitos y mostrando conteo hardcodeado en `GuestTrialCompleteModal`, (2) `DataGridResults` saliéndose del viewport en `InterviewSessionWorkspace` y (3) texto desfasado de `76` retos en `MethodologyModal` y fallback de `AdminDashboardView`.
* **Entregables Implementados:**
  1. **Modo Invitado ([`useExerciseWorkspace.ts`](../apps/web/src/hooks/useExerciseWorkspace.ts), [`GuestTrialCompleteModal.tsx`](../apps/web/src/components/molecules/GuestTrialCompleteModal/GuestTrialCompleteModal.tsx), [`App.tsx`](../apps/web/src/App.tsx), [`TracksView.tsx`](../apps/web/src/components/organisms/TracksView/TracksView.tsx), [`ModuleAccordion.tsx`](../apps/web/src/components/molecules/ModuleAccordion/ModuleAccordion.tsx)):**
     * `handleNextExercise` redirige automáticamente a cualquier reto gratuito pendiente dentro de `GUEST_TRIAL_EXERCISE_IDS` antes de mostrar el modal de registro.
     * `GuestTrialCompleteModal` recibe `solvedCount` y `earnedXp` reales y distingue visualmente entre *Prueba superada (3/3)* y *Reto bloqueado* cuando aún quedan retos gratuitos.
     * `ModuleAccordion` muestra badge `Gratis` en los 3 retos de prueba y candado `Requiere cuenta` en el resto para invitados.
  2. **Viewport de Entrevistas ([`DashboardLayout.tsx`](../apps/web/src/components/templates/DashboardLayout/DashboardLayout.tsx), [`InterviewSessionWorkspace.tsx`](../apps/web/src/components/organisms/InterviewSessionWorkspace/InterviewSessionWorkspace.tsx)):**
     * Bloqueo de altura `h-screen overflow-hidden` + `flex-1 min-h-0` en `<main>` y `min-h-0` en el panel derecho de `InterviewSessionWorkspace` para contener `DataGridResults` dentro del viewport.
  3. **Conteo Curricular ([`MethodologyModal.tsx`](../apps/web/src/components/molecules/MethodologyModal/MethodologyModal.tsx), [`AdminDashboardView.tsx`](../apps/web/src/components/organisms/AdminDashboardView/AdminDashboardView.tsx)):**
     * Actualización a `80 retos validados • 4 rutas (DQL + DML + DDL) • 10 tablas canónicas • 240 pistas progresivas` y fallback `80` en Admin.
* **Verificación:**
  * **Frontend (`npm.cmd --prefix apps/web test -- --run`):** **12 archivos / 88 pruebas aprobadas**.
  * **Build de producción (`npm.cmd --prefix apps/web run build`):** `tsc && vite build` limpio (**2,317 módulos**, 0 errores TypeScript).

---

### Entrada 72: Jerarquía de Registro para Invitados (`Crear cuenta` vs. `Iniciar sesión`)

* **Fecha:** 8 de Diciembre de 2026
* **Rama de Trabajo:** `feat/guest-signup-cta-hierarchy`
* **Objetivo:** Invertir la jerarquía visual de autenticación para visitantes no registrados, promoviendo `Crear cuenta` (`signup`) como CTA principal y manteniendo `Iniciar sesión` (`signin`) como acción secundaria discreta, además de ocultar la campana de notificaciones en modo invitado.
* **Entregables Implementados:**
  1. **Soporte de `mode?: AuthMode` en `onOpenAuth` ([`TopHeader.tsx`](../apps/web/src/components/organisms/TopHeader/TopHeader.tsx), [`SidebarNav.tsx`](../apps/web/src/components/organisms/SidebarNav/SidebarNav.tsx), [`ExerciseHeaderBar.tsx`](../apps/web/src/components/organisms/ExerciseHeaderBar/ExerciseHeaderBar.tsx), [`DashboardLayout.tsx`](../apps/web/src/components/templates/DashboardLayout/DashboardLayout.tsx), [`App.tsx`](../apps/web/src/App.tsx)):**
     * `TopHeader` y `ExerciseHeaderBar` muestran `Iniciar sesión` (`ghost`, `hidden sm:inline-flex`) + `Crear cuenta` (`primary` con `UserPlus`).
     * `TopHeader` oculta la campana de notificaciones cuando `!isAuthenticated`.
     * `SidebarNav` en modo invitado muestra `Crear cuenta gratis` (`secondary`) y enlace discreto `¿Ya tienes cuenta? Iniciar sesión`.
* **Verificación:**
  * **Frontend (`npm.cmd --prefix apps/web test -- --run`):** **12 archivos / 89 pruebas aprobadas**.
  * **Build de producción (`npm.cmd --prefix apps/web run build`):** `tsc && vite build` limpio (**2,317 módulos**, 0 errores TypeScript).

---

### Entrada 73: Auditoría y Corrección Responsiva Integral para iPhone 13 (`390×844` / iOS Safari) y Modo Admin

* **Fecha:** 8 de Diciembre de 2026
* **Rama de Trabajo:** `fix/mobile-responsive-iphone13`
* **Objetivo:** Corregir desbordamientos horizontales, alturas fijas incompatibles con iOS Safari y falta de pestañas apiladas en móvil (`390×844`) en toda la plataforma, incluido el modo Admin.
* **Entregables Implementados:**
  1. **Átomos y Layouts (`100dvh`):**
     * [`Button.tsx`](../apps/web/src/components/atoms/Button/Button.tsx): oculta `kbdShortcut` en móvil (`hidden sm:inline-block`).
     * [`RadioTab.tsx`](../apps/web/src/components/atoms/RadioTab/RadioTab.tsx): `whitespace-nowrap shrink-0` y padding compacto en móvil.
     * [`DashboardLayout.tsx`](../apps/web/src/components/templates/DashboardLayout/DashboardLayout.tsx) y [`WorkspaceLayout.tsx`](../apps/web/src/components/templates/WorkspaceLayout/WorkspaceLayout.tsx): uso de `h-[100dvh]` en vistas bloqueadas y `overflow-x-hidden` en el contenedor raíz.
  2. **IDE, Entrevistas y Catálogo en Móvil:**
     * [`ExerciseHeaderBar.tsx`](../apps/web/src/components/organisms/ExerciseHeaderBar/ExerciseHeaderBar.tsx) y [`MonacoEditorPanel.tsx`](../apps/web/src/components/organisms/MonacoEditorPanel/MonacoEditorPanel.tsx): ajuste de `<Select>` (`w-[132px]`), menú acotado a `100vw - 1.5rem`, y botón compacto `Enviar` en `< 640px`.
     * [`InterviewSessionWorkspace.tsx`](../apps/web/src/components/organisms/InterviewSessionWorkspace/InterviewSessionWorkspace.tsx): pestañas apiladas para móvil (*Consigna*, *Editor SQL*, *Resultados*) con cambio automático a *Resultados* al ejecutar/enviar.
     * [`ModuleAccordion.tsx`](../apps/web/src/components/molecules/ModuleAccordion/ModuleAccordion.tsx): apilado vertical en móvil para filas de ejercicios.
  3. **Modo Admin Responsivo ([`AdminDashboardView.tsx`](../apps/web/src/components/organisms/AdminDashboardView/AdminDashboardView.tsx), [`AdminUsersPanel.tsx`](../apps/web/src/components/organisms/AdminUsersPanel/AdminUsersPanel.tsx), [`UserModerationDrawer.tsx`](../apps/web/src/components/molecules/UserModerationDrawer/UserModerationDrawer.tsx)):**
     * Filtros e inputs con `w-full sm:w-auto sm:min-w-[...]` y drawers laterales con `max-w-full sm:max-w-*` y `h-[100dvh]`.
* **Verificación:**
  * **Vitest (`npm.cmd --prefix apps/web test -- --run`):** **12 archivos / 89 pruebas aprobadas**.
  * **Build (`npm.cmd --prefix apps/web run build`):** **2,317 módulos**, 0 errores TypeScript.
  * **Auditoría Playwright `390×844`:** `overflow: 0` (`scrollWidth === 390`, `headerRight === 390`) en `/`, `/tracks`, `/exercises/...`, `/playground`, `/interviews`, `/reference`, `/achievements` y `/profile`.

---

### Entrada 74: Fase 1 de Pulido — Hardening de Seguridad Real y CI (`security/phase-24-hardening-and-ci`)

* **Fecha:** 21 de Diciembre de 2026
* **Rama de Trabajo:** `security/phase-24-hardening-and-ci`
* **Hoja de Ruta Acordada:**
  1. **Fase 1 (actual):** Hardening de Seguridad y CI.
  2. **Fase 2:** Resiliencia de UI (`ErrorBoundary`) y Experiencia en el Workspace (diagnóstico pedagógico semántico, diff lado a lado, exportación CSV/JSON).
  3. **Fase 3:** Onboarding ligero, Autogestión de cuenta y Auditoría de accesibilidad/contraste dual.
  4. **Fase 4:** Profundización de Producto (Entrevistas Técnicas v2 / `EXPLAIN ANALYZE`).
  5. **Fase 5 (final):** Landing pública/SEO, analítica de embudo y monetización/pagos (Stripe).
* **Entregables Implementados:**
  1. **Configuración, Auth JWT y Cabeceras HTTP:**
     * [`apps/api/app/core/config.py`](../apps/api/app/core/config.py): añadidos `TRUSTED_PROXIES`, `RATE_LIMIT_CLEANUP_INTERVAL_SECONDS` y `ALLOW_HS256_TOKENS=False`.
     * [`apps/api/app/core/auth.py`](../apps/api/app/core/auth.py): bloqueado `HS256` por defecto salvo habilitación explícita (`ALLOW_HS256_TOKENS=True`).
     * [`apps/api/app/main.py`](../apps/api/app/main.py): `/docs`, `/redoc` y `/openapi.json` desactivados cuando `DEBUG=False`; CORS restringido a métodos y cabeceras explícitos; cabecera HSTS bajo HTTPS; carga inicial de `system_state` y tarea periódica de limpieza en `rate_limiter`.
     * [`apps/web/vercel.json`](../apps/web/vercel.json): cabeceras de seguridad HTTP (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`).
  2. **Anti-Spoofing en Rate Limiting:**
     * [`apps/api/app/core/rate_limit.py`](../apps/api/app/core/rate_limit.py): `get_client_ip()` ignora `X-Forwarded-For` si el peer no está en `TRUSTED_PROXIES` y recorre la cadena de derecha a izquierda cuando sí es confiable.
  3. **Blindaje del Analizador AST y Sandbox:**
     * [`apps/api/app/modules/runner/security.py`](../apps/api/app/modules/runner/security.py): ampliación de `DANGEROUS_FUNCTIONS` y `SENSITIVE_TABLES` (PostgreSQL 16), límite `MAX_GENERATE_SERIES_SPAN = 10_000` y `strip_sql_comments()` consciente de literales entre comillas simples.
  4. **Persistencia de Estado Operativo y Auditoría de Seguridad:**
     * [`database/supabase/09_operational_security_persistence.sql`](../database/supabase/09_operational_security_persistence.sql): migración idempotente para `public.system_operational_state` y `public.security_audit_logs` con RLS y `REVOKE ALL FROM anon, authenticated`. *(Aplicada en Supabase Cloud).*
     * [`apps/api/app/core/system_state.py`](../apps/api/app/core/system_state.py): métodos `load_from_supabase()` y `persist_to_supabase()` con fallback gracioso.
     * [`apps/api/app/modules/admin/service.py`](../apps/api/app/modules/admin/service.py): persistencia al actualizar killswitches y lectura combinada de logs de seguridad desde Supabase + buffer en memoria.
     * Persistido asíncrono fire-and-forget en `record_security_violation()` cuando hay credenciales y event loop activo.
  5. **CI y Frontend:**
     * [`.github/workflows/ci.yml`](../.github/workflows/ci.yml): jobs automáticos de `backend` (con servicio `postgres:16-alpine` inicializado con los 3 SQL de sandbox) y `frontend` (`typecheck`, `test`, `build`, `npm audit`).
     * [`apps/web/package.json`](../apps/web/package.json): reemplazo del script roto `lint` por `typecheck` (`tsc --noEmit`).
  6. **Pruebas Nuevas:**
     * [`test_security.py`](../apps/api/tests/test_security.py): funciones/catálogos PG16 ampliados, límite de `generate_series` y preservación de literales en `strip_sql_comments`.
     * [`test_auth.py`](../apps/api/tests/test_auth.py): rechazo de `HS256` por defecto y anti-spoofing de `X-Forwarded-For`.
     * [`test_admin.py`](../apps/api/tests/test_admin.py): fallback gracioso de `system_state.load_from_supabase()` / `persist_to_supabase()`.
* **Verificación Ejecutada:**
  * **Backend completo en vivo (`qurio-postgres-sandbox` activo):** **122/122 aprobadas, 0 fallidas, 0 errores** (`77.07s`) tras alinear las 6 aserciones de copy humanizado en [`test_integration.py`](../apps/api/tests/test_integration.py) y evitar el cierre cross-loop del pool en [`test_interviews.py`](../apps/api/tests/test_interviews.py).
  * **Frontend (`typecheck` + `vitest` + `build`):** **0 errores TypeScript**, **12 archivos / 89 pruebas aprobadas**, build limpio (**2,317 módulos**, 7.46s).

---

### Entrada 75: Fase 2 de Pulido — Resiliencia de UI y Experiencia en Workspace (`feat/phase-25-ui-resilience-and-workspace-ux`)

* **Fecha:** 21 de Diciembre de 2026
* **Rama de Trabajo:** `feat/phase-25-ui-resilience-and-workspace-ux` (creada sobre `security/phase-24-hardening-and-ci`)
* **Entregables Implementados:**
  1. **Diagnóstico Semántico Pedagógico Determinista:**
     * [`apps/api/app/modules/runner/schemas.py`](../apps/api/app/modules/runner/schemas.py) y [`apps/web/src/types/index.ts`](../apps/web/src/types/index.ts): campos opcionales retrocompatibles `diagnostic_code` y `diagnostic_hint` en `DiffResult`.
     * [`apps/api/app/modules/runner/evaluator.py`](../apps/api/app/modules/runner/evaluator.py): `_diagnose_semantic_mismatch()` clasifica causas frecuentes (`COLUMN_ALIAS_MISMATCH`, `DUPLICATE_ROWS`, `MISSING_NULL_JOIN_ROWS`, `MISSING_ROWS`, `EXTRA_ROWS`, `WRONG_ROW_ORDER`, `VALUE_MISMATCH`) sin llamadas a LLMs.
  2. **Resiliencia de UI (`ErrorBoundary` + Reintento):**
     * [`apps/web/src/components/organisms/ErrorBoundary/ErrorBoundary.tsx`](../apps/web/src/components/organisms/ErrorBoundary/ErrorBoundary.tsx): límite de error global bajo *Terminal Glow Minimal* con recuperación (`Reintentar` y `Volver al inicio`), conectado en [`apps/web/src/main.tsx`](../apps/web/src/main.tsx).
     * Botón `Reintentar consulta` en estado `ERROR` de [`DataGridResults.tsx`](../apps/web/src/components/organisms/DataGridResults/DataGridResults.tsx), conectado en [`App.tsx`](../apps/web/src/App.tsx) y [`SqlPlaygroundView.tsx`](../apps/web/src/components/organisms/SqlPlaygroundView/SqlPlaygroundView.tsx).
  3. **Comparativa Visual Lado a Lado y Exportación CSV/JSON:**
     * [`apps/web/src/lib/exportResults.ts`](../apps/web/src/lib/exportResults.ts): `buildCsvContent()` (RFC 4180), `buildJsonContent()`, `exportResultsAsCsv()` y `exportResultsAsJson()`.
     * [`DataGridResults.tsx`](../apps/web/src/components/organisms/DataGridResults/DataGridResults.tsx): botones `CSV` / `JSON` en modo Playground con éxito y filas; bloque *Diagnóstico sugerido* y muestras lado a lado (`Resultado esperado (muestra)` vs `Tu resultado (muestra)`) con resaltado de filas discrepantes.
  4. **Pruebas Nuevas:**
     * [`apps/api/tests/test_evaluator.py`](../apps/api/tests/test_evaluator.py): `test_evaluator_diagnostic_codes_and_hints`.
     * [`apps/web/src/tests/workspaceUx.test.tsx`](../apps/web/src/tests/workspaceUx.test.tsx): 6 pruebas cubriendo `ErrorBoundary`, `exportResults` y `DataGridResults`.
* **Verificación Ejecutada:**
  * **Backend (`test_evaluator`, `test_security`, `test_auth`):** **54/54 aprobadas** (`0.23s`).
  * **Frontend (`typecheck` + `vitest` + `build`):** **0 errores TypeScript**, **13 archivos / 95 pruebas aprobadas**, build limpio (**2,319 módulos**, `7.39s`).

---

### Entrada 76: Remediación Integral de Auditoría Pedagógica y Lógica (`fix/pedagogical-audit-remediation`)

* **Fecha:** 21 de Diciembre de 2026
* **Rama de Trabajo:** `fix/pedagogical-audit-remediation` (creada sobre `feat/phase-25-ui-resilience-and-workspace-ux`)
* **Entregables Implementados:**
  1. **Bloque 1 — Integridad de Evaluación y Validación AST/DDL:**
     * Corrección de falsos positivos críticos en `#7` (`LIKE 'c%'`, 2/15 filas), `#25` (`proveedor_id` con `HAVING COUNT(*) > 2`, 4/5 proveedores) y `#71` (`verification_query` sin `WHERE almacen_id = 2`, verifica las 19 filas de `inventario`).
     * Endurecimiento de `verification_query` en `#73` (valida PK, `SERIAL`, longitudes/precisiones), `#74` (valida PK, 2 FKs a `productos`/`clientes` y `CHECK` sobre `calificacion` tolerando múltiples `CHECK` equivalentes) y `#75` (valida `is_nullable = 'NO'` y `data_type = 'boolean'`).
     * Validación AST en [`apps/api/app/modules/runner/evaluator.py`](../apps/api/app/modules/runner/evaluator.py) exigiendo `INSERT INTO ... SELECT` (#67) y `DROP ... IF EXISTS` (#76, #80), con nuevas pruebas en [`test_evaluator.py`](../apps/api/tests/test_evaluator.py).
  2. **Bloque 2 — Progresión para Principiantes (0 Conocimiento SQL):**
     * Eliminación de `ORDER BY` prematuro en `#11` y `#13` (`check_order=False`).
     * Reordenamiento del Módulo 3 (`#14` con `ORDER BY email ASC`, `#15` Multi-Criterio antes de `#16` `LIMIT 5` con desempate) e inversión de la curva del Módulo 7 (3 tablas primero en `#39`/`#40`, 5 tablas después en `#41`/`#42`).
     * Depuración de jerga avanzada y conceptos adelantados en Ruta 1 y [`moduleGuides.ts`](../apps/web/src/lib/moduleGuides.ts), explicitando tablas origen en los prompts y añadiendo introducción básica en la Guía del Módulo 1.
     * Reinicio de `selectedTableIndex` al cambiar de ejercicio en [`ExerciseSpecPanel.tsx`](../apps/web/src/components/organisms/ExerciseSpecPanel/ExerciseSpecPanel.tsx) y alineación de penalización de pistas (`-15% / -30% / -45%`) en [`.agents/rules/sql-pedagogy.md`](../.agents/rules/sql-pedagogy.md).
  3. **Bloque 3 — Corrección Técnica, Teoría y Ambigüedades de Negocio:**
     * Corrección del alias roto `t_geo` en `#42`, de la afirmación sobre FK vs PK compuesta en `#40`, y reemplazo de LaTeX crudo en `#44` (`A ∩ B`) y `#77` (`` `O(log N)` `` / `` `O(N)` ``).
     * Precisión en títulos, objetivos, alcances (`#10`, `#32`, `#33`, `#34`, `#35`, `#43`, `#53`, `#55`, `#56`, `#58`, `#63`), `sample_tables` (`#21`, `#25`, `#60`, `#73`, `#76` con `SAMPLE_TABLE_AUDITORIA_OBSOLETA`) y detalles menores en [`catalog.py`](../apps/api/app/modules/interviews/catalog.py) (`int-jr-02`, `int-mid-01`).
  4. **Bloque 4 — Blindaje Anti-Spoilers, Pistas y Sincronía Triple:**
     * Reescritura de 5 ejemplos en [`sqlReference.ts`](../apps/web/src/lib/sqlReference.ts) (0 spoilers literales) y renombrado de `reseñas` → `comentarios_clientes`.
     * Recalibración de Pistas 2 y 3 (y reducción de spoilers en prompts `#38`, `#47`, `#68`, `#71`) en Rutas 2, 3 y 4.
     * Sincronización completa de [`fallbackCurriculum.ts`](../apps/web/src/lib/fallbackCurriculum.ts) (sin exponer `solution_query`, `verification_query` ni `setup_sql`) y [`database/supabase/02_seed_curriculum.sql`](../database/supabase/02_seed_curriculum.sql) (80 ejercicios y 240 pistas).
* **Verificación Ejecutada:**
  * **Backend (`test_schema_consistency`, `test_evaluator`, `test_interviews`):** **26/26 aprobadas** (`5.76s`) contra PostgreSQL 16 sandbox.
  * **Pruebas negativas de falsos positivos (en vivo):** **11/11 aprobadas** (incluyendo aceptación de doble `CHECK` equivalente en `#74` y 0 spoilers en `sqlReference.ts`).
  * **Frontend (`vitest` + `tsc && vite build`):** **13 archivos / 95 pruebas aprobadas**, build limpio (**2,319 módulos**, `6.44s`).

---

### Entrada 77: Fase 3 de Pulido — Onboarding Ligero, Autogestión de Cuenta y Accesibilidad (`feat/phase-26-onboarding-account-a11y`)

* **Fecha:** 21 de Diciembre de 2026
* **Rama de Trabajo:** `feat/phase-26-onboarding-account-a11y` (creada sobre `fix/pedagogical-audit-remediation`)
* **Entregables Implementados:**
  1. **Contraste WCAG AA Dual y Accesibilidad de Modales (`useFocusTrap`):**
     * [`apps/web/src/index.css`](../apps/web/src/index.css): `--color-content-muted` calibrado a `100 116 139` (`#64748B`, ~4.76:1 sobre blanco) en modo claro y `125 141 163` (`#7D8DA3`, ≥4.8:1 sobre `#172033`) en modo oscuro.
     * [`apps/web/src/hooks/useFocusTrap.ts`](../apps/web/src/hooks/useFocusTrap.ts): foco inicial al abrir, ciclo `Tab`/`Shift+Tab`, cierre con `Escape` y restauración de foco al elemento disparador (conectado en `AuthModal`, `EditProfileModal`, `RevealSolutionModal`, `GuestTrialCompleteModal`, `PrivacyModal` y `MethodologyModal`).
  2. **Onboarding Ligero (`OnboardingCard`):**
     * [`apps/web/src/components/molecules/OnboardingCard/OnboardingCard.tsx`](../apps/web/src/components/molecules/OnboardingCard/OnboardingCard.tsx) integrado en [`DashboardHomeView.tsx`](../apps/web/src/components/organisms/DashboardHomeView/DashboardHomeView.tsx): 3 rutas de arranque (*Desde cero*, *Ya sé lo básico*, *Preparo entrevista técnica*) visible solo cuando `completedCount === 0` y saltable con persistencia en `localStorage` (`qurio_onboarding_dismissed`).
  3. **Autogestión de Cuenta y Seguridad (Backend + Frontend):**
     * [`apps/api/app/modules/account/router.py`](../apps/api/app/modules/account/router.py) registrado en [`apps/api/app/main.py`](../apps/api/app/main.py): endpoint `DELETE /api/v1/account/me` protegido por JWT (`get_required_current_user`) con bloqueo explícito de auto-eliminación para administradores (`HTTP 400`).
     * [`apps/web/src/lib/api.ts`](../apps/web/src/lib/api.ts): método `api.deleteMyAccount()`.
     * [`apps/web/src/components/molecules/AccountSecurityCard/AccountSecurityCard.tsx`](../apps/web/src/components/molecules/AccountSecurityCard/AccountSecurityCard.tsx) conectado en [`UserProfileView.tsx`](../apps/web/src/components/organisms/UserProfileView/UserProfileView.tsx) y [`App.tsx`](../apps/web/src/App.tsx): cambio de contraseña con validación inline (mínimo 8 caracteres), cierre de sesión y auto-eliminación con *hold-to-confirm* (`1500ms`) y protección de cuentas admin.
  4. **Limpieza de Sesión Local al Cerrar Sesión (`signOut` / `SIGNED_OUT`):**
     * [`apps/web/src/lib/persistence.ts`](../apps/web/src/lib/persistence.ts): `clearUserSessionStorage()` elimina `qurio_query_history`, `qurio_playground_tabs_v1`, `qurio_draft_sql_*`, intentos locales, perfil local y `qurio_onboarding_dismissed` preservando preferencias de UI (`qurio_theme`, `qurio_playground_results_pct`).
     * [`apps/web/src/hooks/useAuth.tsx`](../apps/web/src/hooks/useAuth.tsx) y [`apps/web/src/App.tsx`](../apps/web/src/App.tsx): invocación en `signOut()` y `SIGNED_OUT`, y `key={user?.id || 'guest'}` en `<SqlPlaygroundView />` para reiniciar el estado en memoria inmediatamente.
  5. **Corrección de Foco en Modales (`useFocusTrap`) y Pruebas:**
     * Estabilización de `onClose` con `useRef` en [`apps/web/src/hooks/useFocusTrap.ts`](../apps/web/src/hooks/useFocusTrap.ts) para evitar pérdida de foco al escribir en inputs (`AuthModal`, etc.).
     * [`apps/api/tests/test_account.py`](../apps/api/tests/test_account.py): 3 pruebas (401 invitado, 400 admin, 200 estudiante vía Supabase Admin API mock).
     * [`apps/web/src/tests/phase26Ux.test.tsx`](../apps/web/src/tests/phase26Ux.test.tsx): 7 pruebas (`OnboardingCard`, `AccountSecurityCard`, `useFocusTrap` + regresión de input y `clearUserSessionStorage`).
* **Verificación Ejecutada:**
  * **Backend (`test_account`, `test_auth`, `test_security`, `test_evaluator`):** **58/58 aprobadas** (`0.64s`).
  * **Frontend (`typecheck` + `vitest` + `build`):** **0 errores TypeScript**, **14 archivos / 102 pruebas aprobadas**, build limpio (**2,322 módulos**, `6.73s`).

---

### Entrada 78: Fase 4 de Pulido — Entrevistas Técnicas SQL v2 (`feat/phase-27-technical-interviews-v2`)

* **Fecha:** 21 de Diciembre de 2026
* **Rama de Trabajo:** `feat/phase-27-technical-interviews-v2` (creada desde `main`)
* **Entregables Implementados:**
  1. **Banco Ampliado a 18 Retos Deterministas y Rotación Inteligente:**
     * [`database/supabase/10_interview_v2_rotation.sql`](../database/supabase/10_interview_v2_rotation.sql): migración idempotente que añade `challenge_ids JSONB` a `public.interview_sessions` (retrocompatible con sesiones v1). *(Pendiente de aplicar en Supabase Cloud).*
     * [`apps/api/app/modules/interviews/catalog.py`](../apps/api/app/modules/interviews/catalog.py): 9 nuevos retos deterministas (3 por plantilla: `int-jr-04..06`, `int-mid-04..06`, `int-sr-04..06`), totalizando **18 retos** (6 por nivel) con `recommended_track_slug` y `recommended_module_label`.
     * [`apps/api/app/modules/interviews/service.py`](../apps/api/app/modules/interviews/service.py): rotación por sesión (`_select_rotated_challenge_ids`) que sortea 3 de 6 retos evitando repetir los de la sesión inmediata anterior del mismo nivel, con fallback automático si la migración `10` aún no se ha ejecutado.
  2. **Rúbrica AST de Calidad de Consulta (`SQLGlot`):**
     * [`apps/api/app/modules/interviews/quality.py`](../apps/api/app/modules/interviews/quality.py): `analyze_sql_quality()` detecta `SELECT *` (excluyendo `COUNT(*)`), `NOT IN (SELECT ...)` y `SELECT DISTINCT` redundante con `GROUP BY`.
  3. **Post-Mortem Conectado al Currículum y Lobby:**
     * [`apps/api/app/modules/interviews/schemas.py`](../apps/api/app/modules/interviews/schemas.py) y [`apps/web/src/types/index.ts`](../apps/web/src/types/index.ts): `pool_size`, `quality_notes`, `recommended_track_slug` y `recommended_module_label`.
     * [`InterviewTemplateCard.tsx`](../apps/web/src/components/molecules/InterviewTemplateCard/InterviewTemplateCard.tsx): muestra tamaño del banco rotativo (`3 retos (banco de 6)`).
     * [`InterviewPostMortemView.tsx`](../apps/web/src/components/organisms/InterviewPostMortemView/InterviewPostMortemView.tsx), [`InterviewsView.tsx`](../apps/web/src/components/organisms/InterviewsView/InterviewsView.tsx) y [`App.tsx`](../apps/web/src/App.tsx): bloque *Calidad de consulta (AST)* y botón `Repasar: ...` enlazado a la ruta curricular correspondiente.
* **Verificación Ejecutada:**
  * **Backend en vivo (`qurio-postgres-sandbox`):** `test_interviews.py`, `test_security.py` y `test_evaluator.py` — **52/52 aprobadas** (`4.65s`), incluyendo ejecución real de las **18 soluciones** en `interview_saas`, verificación de rotación sin repetición inmediata y rúbrica AST.
  * **Frontend (`typecheck` + `vitest` + `build`):** **0 errores TypeScript**, **15 archivos / 109 pruebas aprobadas**, build limpio (**2,325 módulos**, `6.84s`).

---

### Entrada 79: Preparación de Infraestructura para Despliegue en Railway + Vercel (`infra/railway-vercel-deploy`)

* **Fecha:** 21 de Diciembre de 2026
* **Rama de Trabajo:** `infra/railway-vercel-deploy` (creada desde `main`)
* **Entregables Implementados:**
  1. **Sandbox PostgreSQL Autocontenido para Railway:**
     * [`database/sandbox/Dockerfile`](../database/sandbox/Dockerfile): imagen `postgres:16-alpine` con los scripts `01_init.sql`, `02_ecommerce_seed.sql`, `03_interview_saas_seed.sql` y `04_override_student_password.sh` + `HEALTHCHECK`.
     * [`database/sandbox/04_override_student_password.sh`](../database/sandbox/04_override_student_password.sh): sobrescribe de forma segura la contraseña de `readonly_student` mediante `SANDBOX_DB_PASSWORD` usando `format(... %L) \gexec` en `psql`.
  2. **API FastAPI Lista para Railway:**
     * [`apps/api/Dockerfile`](../apps/api/Dockerfile): `CMD` actualizado para respetar `${PORT:-8000}` inyectado por Railway.
     * [`apps/api/railway.toml`](../apps/api/railway.toml): configuración de builder `DOCKERFILE`, healthcheck `/api/v1/health` y política de reinicio.
  3. **Documentación de Despliegue:**
     * [`docs/DEPLOY_RAILWAY_VERCEL.md`](../docs/DEPLOY_RAILWAY_VERCEL.md): guía paso a paso para Railway (`postgres-sandbox` privado + `qurio-api` público), Vercel (`apps/web`), URLs de autenticación en Supabase y `Usage Limit`.
* **Verificación Ejecutada:**
  * `apps/api/.venv/Scripts/python.exe -m pytest apps/api/tests/test_schema_consistency.py apps/api/tests/test_security.py apps/api/tests/test_evaluator.py`: **51/52 aprobadas** (`test_security.py` 30/30, `test_evaluator.py` 17/17, `test_schema_consistency.py` 4/5; el test en vivo `test_curriculum_pedagogical_rubric_and_sandbox_determinism` no pudo conectar porque Docker Desktop no estaba iniciado en este entorno).

---

### Entrada 80: Puesta en Marcha en Vivo (Vercel + Railway + Supabase) y Flujo Operativo de Despliegue

* **Fecha:** 21 de Diciembre de 2026
* **Rama Git:** `main`
* **Infraestructura Desplegada y Verificada:**
  1. **Railway (`US East` — Trial Workspace con \$5 USD de crédito):**
     * **Sandbox SQL (`database/sandbox`):** servicio privado (`Unexposed service`, sin dominio público ni TCP proxy), inicializado con `01_init.sql`, `02_ecommerce_seed.sql`, `03_interview_saas_seed.sql` y `04_override_student_password.sh`, escuchando en puerto `5432` vía red privada (`*.railway.internal`).
     * **API FastAPI (`apps/api`):** desplegada en `https://qurio-api-production.up.railway.app` con `Builder = Dockerfile`, healthcheck en `/api/v1/health`, `DEBUG = false`, `TRUSTED_PROXIES = ["*"]` y `CORS_ORIGINS = ["https://qurio-kohl.vercel.app"]` (sin barra diagonal final).
     * **Verificación en vivo:** `GET https://qurio-api-production.up.railway.app/api/v1/health` respondió `{"status": "healthy", "sandbox_database": "connected", "error": null}`.
  2. **Vercel (`apps/web`):**
     * Desplegado en `https://qurio-kohl.vercel.app` con `VITE_API_BASE_URL = https://qurio-api-production.up.railway.app/api/v1`, `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
     * **Verificación E2E manual en producción:** ejecución de consultas SQL desde el frontend hacia el sandbox vía Railway confirmada operando correctamente tras alinear `CORS_ORIGINS` y redesplegar.
* **Flujo Operativo Establecido para Futuros Cambios:**
  1. Trabajar cambios en rama `feat/...` o `fix/...`, validar localmente (`pytest` + `typecheck` + `vitest` + `build`).
  2. Fusionar a `main` y hacer `git push origin main` para disparar auto-despliegue en Vercel y Railway (recomendado configurar *Watch Paths* `/apps/api/**` y `/database/sandbox/**` en Railway para evitar rebuilds innecesarios cuando solo cambia el frontend).
  3. **Pasos manuales fuera de `git push`:** nuevas migraciones `database/supabase/*.sql` (aplicar en SQL Editor de Supabase), cambios curriculares en `seed_data.py` (ejecutar `sync_supabase_curriculum.py`), actualización de `Site URL` / `Redirect URLs` en Supabase Auth y nuevas variables de entorno en Vercel/Railway.

---

### Entrada 81: Estado de Confirmación de Registro Adaptativo en `AuthModal` (`fix/auth-modal-signup-confirmation-state`)

* **Fecha:** 21 de Diciembre de 2026
* **Rama de Trabajo:** `fix/auth-modal-signup-confirmation-state` (creada desde `main`)
* **Cambio Implementado:**
  * [`apps/web/src/components/molecules/AuthModal/AuthModal.tsx`](../apps/web/src/components/molecules/AuthModal/AuthModal.tsx): la vista de éxito tras el registro ahora respeta el flag `signupSuccess.requiresEmail` (ya retornado por `useAuth.tsx`):
    * Si `!isDemo && !requiresEmail` (confirmación de email desactivada en Supabase): muestra `CheckCircle2`, badge `CUENTA ACTIVADA`, título `¡Bienvenido a Qurio!` y botón `Comenzar a practicar` (sin el aviso de revisar Spam).
    * Si `!isDemo && requiresEmail` (confirmación de email activa en Supabase): conserva la pantalla de `CORREO DE ACTIVACIÓN ENVIADO` / `Revisa tu correo`.
    * Si `isDemo`: conserva el aviso de modo demo local.
* **Verificación Ejecutada:**
  * `apps/web`: `typecheck` limpio (`tsc --noEmit`), `vitest` **15/15 archivos — 109/109 pruebas aprobadas**, y `build` de producción limpio (**2,325 módulos**, `6.56s`).

---

### Entrada 82: Revisión y Clarificación de las 16 Guías Teóricas de Módulo (`fix/module-guides-clarity`)

* **Fecha:** 22 de Diciembre de 2026
* **Rama de Trabajo:** `fix/module-guides-clarity` (creada desde `main`)
* **Cambio Implementado:**
  * [`apps/web/src/lib/moduleGuides.ts`](../apps/web/src/lib/moduleGuides.ts): reescritura completa de las **16 guías** (resúmenes, orden lógico, diagramas de transformación, ejemplos resueltos, errores frecuentes y consejos prácticos) para hacerlas más explícitas y naturales para estudiantes que parten desde cero.
  * Eliminadas frases robóticas o jerga opaca (`al vuelo`, `colapsa`, `tupla`, `MVCC`, `pg_class`, `pg_attribute`, `pg_constraint`, `encubierto`, `deduplicación`, `abastecimiento entre tablas`, `depurarás`, `punteros activos`, `no materializadas`, `proyectar`, `lógica de tres valores`, `O(N)`/`O(log N)`).
  * Ampliados los ejemplos resueltos (2 por módulo, 3 en Módulo 13) respetando todos los invariantes anti-spoilers (`detalle_pedidos`, `almacenes`, `inventario`, `proveedores` ausentes).
* **Verificación Ejecutada:**
  * Búsqueda de frases robóticas/jerga prohibida: **0 coincidencias**.
  * `apps/web`: `vitest` **15/15 archivos — 109/109 pruebas aprobadas** y build de producción limpio (`tsc && vite build`).

---

### Entrada 83: Descubrimiento de Guías de Módulo y Claridad de XP en Pistas (`feat/module-guide-discovery`)

* **Fecha:** 22 de Diciembre de 2026
* **Rama de Trabajo:** `feat/module-guide-discovery` (creada desde `main`)
* **Entregables Implementados:**
  1. **Persistencia de Guías Leídas (`persistence.ts`):**
     * Clave `qurio_read_module_guides_v1` con `getReadModuleGuideIds()`, `isModuleGuideRead()` y `markModuleGuideRead()`, integrada en `clearUserSessionStorage()`.
  2. **Paso 0 ("Lección teórica") en Temario (`ModuleAccordion.tsx` / `TracksView.tsx`):**
     * Primera fila destacada al expandir cada módulo (`Lección teórica: [módulo]`, badge `~2 min`, estado `Recomendado antes de empezar` / `Leída`).
  3. **Apertura Contextual en "Desde cero" (`DashboardHomeView.tsx` / `App.tsx` / `ModuleGuideModal.tsx`):**
     * Al elegir *"Desde cero"* y no haber leído la Guía del Módulo 1, abre `ModuleGuideModal` con CTA contextual `Entendido, empezar Reto #1`.
     * `ModuleGuideModal` marca la guía como leída al abrirse y soporta `ctaLabel` y `onGuideRead`.
  4. **Banner Colapsable y Claridad de XP en Pistas (`ExerciseSpecPanel.tsx`):**
     * Banner destacado cuando la guía del módulo actual no ha sido leída (`Leer guía (~2 min)`) que se oculta automáticamente al abrirla.
     * Botón de pistas actualizado a `Revelar pista (-X% de este reto → +Y XP)` con nota explícita de que nunca resta XP acumulado.
  5. **Rescate Tras 2 Intentos Fallidos (`DataGridResults.tsx`):**
     * Botón `Ver Guía del módulo (sin penalización)` tanto en estado `ERROR` como en `diff` a partir del 2.º fallo.
* **Verificación Ejecutada:**
  * `apps/web`: `vitest` **15/15 archivos — 113/113 pruebas aprobadas** (4 pruebas nuevas en `uxUpgrade.test.tsx`) y build de producción limpio (`tsc && vite build`).

---

### Entrada 84: Perfil Público Opt-In (`/u/:slug`) y Corrección de Preload `vendor-admin` (`feat/public-profiles-and-admin-stealth`)

* **Fecha:** 22 de Diciembre de 2026
* **Rama de Trabajo:** `feat/public-profiles-and-admin-stealth` (creada desde `main`)
* **Entregables Implementados:**
  1. **Corrección de Sigilo de Administración (`apps/web/vite.config.ts`):**
     * Eliminado el `manualChunks` forzado de `vendor-admin` que provocaba que Vite/Rollup inyectara `<link rel="modulepreload" href="/assets/vendor-admin-*.js">` en `dist/index.html` para todos los visitantes.
     * Verificado en `apps/web/dist/index.html`: `AdminDashboardView` ahora se compila como un chunk estrictamente perezoso (`AdminDashboardView-v0uW6JYU.js`, 68.79 kB) y ya no se precarga.
  2. **Migración SQL de Perfiles Públicos (`database/supabase/11_public_profiles.sql`):**
     * Añadidas columnas `is_public_profile BOOLEAN NOT NULL DEFAULT FALSE` y `public_slug VARCHAR(40)` en `public.user_profiles`.
     * Índice único case-insensitive parcial (`idx_user_profiles_public_slug_lower`) y constraint `CHECK` de formato URL-safe sin `--`.
     * Se mantienen intactas las políticas RLS estrictas: no se reabre lectura pública sobre `user_profiles`, intentos ni progreso.
  3. **Módulo Backend FastAPI (`apps/api/app/modules/profiles/`):**
     * `GET /api/v1/profiles/me/sharing` y `PATCH /api/v1/profiles/me/sharing` (autenticados, validación de formato/longitud/slugs reservados, detección de conflictos `409`).
     * `GET /api/v1/profiles/public/{slug}` (público con rate limit por IP 60 req/min, respuesta `404` genérica para inexistentes/privados).
     * DTO público estrictamente filtrado sin `email`, `id`/`user_id`, `username`, `role` ni `submitted_sql`.
  4. **Frontend React (`apps/web`):**
     * Nuevos tipos (`ProfileSharingSettings`, `PublicProfileData`, etc.) y ruta `'public-profile'` (`/u/:slug`) en `routing.ts` y `useAppRouter.ts`.
     * Métodos `getMyProfileSharing`, `updateMyProfileSharing` y `getPublicProfile` en `src/lib/api.ts`.
     * Nueva molécula `PublicProfileShareCard` integrada en `UserProfileView` (toggle accesible `role="switch"`, edición/validación inline de slug, copiar enlace y vista previa).
     * Nuevo organismo lazy `PublicProfileView` (portafolio SQL con cabecera, métricas, progreso por las 4 rutas, constancias verificadas enlazadas a `/verify/:code`, logros, actividad de 90 días y estado 404 tematizado SQL).
* **Verificación Ejecutada:**
  * Backend: `apps/api/.venv/Scripts/python.exe -m pytest apps/api/tests/test_profiles.py` -> **3/3 pruebas aprobadas**.
  * `apps/web`: `tsc --noEmit` limpio, `vitest` **15/15 archivos — 113/113 pruebas aprobadas**, y `npm.cmd run build` limpio (`dist/index.html` sin preload de `vendor-admin` ni `AdminDashboardView`).
  * Pendiente operativo para producción: ejecutar `database/supabase/11_public_profiles.sql` en el SQL Editor de Supabase Cloud.
  * Nota: `test_schema_consistency.py::test_curriculum_pedagogical_rubric_and_sandbox_determinism` no se pudo completar en esta corrida por timeout al conectar con PostgreSQL sandbox local (4/5 pasaron; no hubo cambios en el currículum ni en el sandbox).

---

### Entrada 85: Notificaciones No Invasivas de Logros y Persistencia Autoritativa (`feat/achievement-notifications`)

* **Fecha:** 22 de Diciembre de 2026
* **Rama de Trabajo:** `feat/achievement-notifications` (creada desde `main`)
* **Entregables Implementados:**
  1. **Módulo Backend de Logros (`apps/api/app/modules/achievements/`):**
     * Espejo autoritativo del catálogo de 14 logros (`02_seed_curriculum.sql` y `apps/web/src/lib/api.ts`) con reglas puras en `compute_eligible_achievement_ids`.
     * `sync_and_unlock_achievements` consulta `user_achievements`, `exercise_attempts` y `user_profiles` en paralelo con `service_role`, inserta de forma idempotente en `public.user_achievements` (`on_conflict=user_id,achievement_id`, `resolution=ignore-duplicates`) y devuelve únicamente los logros recién desbloqueados (`UnlockedAchievementDTO`).
     * Integrado en `POST /api/v1/exercises/{exercise_id}/submit` devolviendo `newly_unlocked_achievements` en `EvaluationResponse` (tanto en `PASSED` como en `FAILED` para capturar `first-query`). No muta `user_profiles.xp` directamente.
  2. **Persistencia y Estado en Frontend (`apps/web/src/lib/` y `src/hooks/`):**
     * Nuevo tipo `NewlyUnlockedAchievement` y campo opcional `newly_unlocked_achievements` en `EvaluationResponse`.
     * `persistence.getUserUnlockedAchievements`, `getSeenAchievementIds` y `saveSeenAchievementIds` (con inicialización silenciosa sin falsos positivos en el primer arranque).
     * `evaluateUserAchievements` acepta `persistedUnlockedMap` para preservar `unlocked_at` real de Supabase.
     * Nuevo hook `useAchievementNotifications` con cola deduplicada, contador de no vistos, resaltado `Nuevo` al visitar `Logros y rangos` y fallback reactivo para invitados.
  3. **UI de 2 Capas (*Terminal Glow Minimal*, Atomic Design Pragmático):**
     * Nueva molécula `AchievementToast` (esquina inferior derecha en desktop / superior en móvil, `role="status"`, `aria-live="polite"`, pausa en hover/foco, autocierre a 4.5 s, contador `+{n} más` y supresión mientras `ModuleCompletedModal` está abierto).
     * Indicador pasivo de logros no vistos en `SidebarNav` (badge numérico expandido / punto esmeralda colapsado) propagado desde `DashboardLayout`.
     * Resaltado `Nuevo` en `AchievementCard` / `AchievementsView`.
* **Verificación Ejecutada:**
  * Backend: `test_achievements.py` (**9/9**), `test_profiles.py` (**3/3**), `test_schema_consistency.py` (**4/5** — el test `test_curriculum_pedagogical_rubric_and_sandbox_determinism` dio timeout conectando a `localhost:5433` en el entorno actual).
  * Frontend: `typecheck` limpio (`tsc --noEmit`), `vitest` (**117/117** incluyendo `achievements.test.ts` 7/7 y `AchievementToast.test.tsx` 3/3 en `jsdom`) y build de producción limpio (`2330` módulos en `6.92s`).

---

### Entrada 86: Madurez Pedagógica v2 — Modalidades (`write`/`debug`/`complete`), 88 Retos, Sonda `EXPLAIN` y Metodología Humanizada (`feat/pedagogical-maturity-v2`)

* **Fecha:** 25 de Diciembre de 2026
* **Rama de Trabajo:** `feat/pedagogical-maturity-v2` (creada desde `main`, pendiente de verificación contra Docker PostgreSQL antes de merge)
* **Entregables Implementados:**
  1. **Diversidad Cognitiva (Fase 1):**
     * Nuevo campo `exercise_type: Literal["write", "debug", "complete"] = "write"` en `ExercisePublicDTO`, `ExerciseDetail`, `repository.py`, `sync_supabase_curriculum.py`, `types/index.ts` y migración idempotente `database/supabase/12_exercise_types.sql`.
     * **13 retos de depuración (`debug`)** con errores semánticos reales de Brass & Goldberg (2006) en `initial_code` (incluyendo el nuevo `#81` de trampa `NOT IN` con `NULL`).
     * **6 retos de completación guiada (`complete`)** al inicio de los módulos de mayor carga cognitiva (`M04`, `M05`, `M06`, `M10`, `M11`, `M12`).
     * **69 retos de escritura desde cero (`write`)** y retiro de spoilers de cláusula en cierres de M07–M12.
  2. **Expansión Curricular 80 → 88 Retos y 264 Pistas (Fase 2):**
     * 4 retos técnicos de lagunas PostgreSQL (`...0081..0084`): trampa `NOT IN` + `NULL` vs `NOT EXISTS`, división segura con `NULLIF`, fechas analíticas (`DATE_TRUNC` + `INTERVAL`) y media móvil con marco de ventana (`ROWS BETWEEN 2 PRECEDING AND CURRENT ROW`).
     * 4 retos integradores (*Capstones*, `...0085..0088`), uno al cierre de cada ruta formativa sin spoilers de cláusula.
     * Sincronización total en `seed_data.py`, `fallbackCurriculum.ts` (sin campos internos sensibles) y `database/supabase/02_seed_curriculum.sql` (264 pistas en 3 niveles).
  3. **UI de Modalidad, Sonda `EXPLAIN` Segura y Metodología Humanizada (Fase 3):**
     * `ExerciseSpecPanel` muestra un `Badge` de modalidad (`Escribir` / `Depurar` / `Completar`) y avisos contextuales breves para `debug` y `complete`.
     * Sonda interna `explain_probe_sql` en `runner/service.py` (sin habilitar `EXPLAIN` arbitrario en `security.py`) para los retos de `CREATE INDEX` del Módulo 16 (`#77`, `#78`, `#79` y `#88`), mostrando comparativa `Antes` → `Después` en `DataGridResults`.
     * Reescritura humanizada de `MethodologyModal.tsx` (título *Cómo funciona Qurio*, lenguaje claro sin jerga académica pesada, 3 formas de practicar y footer actualizado a 88 retos / 264 pistas).
  4. **Alineación Global:**
     * Umbral de `master-sql`, esquemas de `profiles`/`admin`/`certificates`, tests backend/frontend y `qurio_pedagogical_specification_ai_agent_framework.md` actualizados a **88 retos / 264 pistas**.
* **Verificación Ejecutada (100% en verde):**
  * `test_schema_consistency.py`: **5/5 pasaron en 5.63s** contra PostgreSQL 16 Sandbox real (88 retos, 264 pistas, 1..20 filas, determinismo, anti-spoilers y modalidades `write`/`debug`/`complete`).
  * Sonda `EXPLAIN` en Módulo 16 (`#84, #85, #86, #88`): **4/4** pasaron de `Seq Scan` a `Index Scan` (`uses_index=True`) con el índice exacto creado.
  * Validación en vivo de `initial_code` en los **13 retos `debug`**: **13/13** fallan/dan error antes de corregirse (10 errores semánticos + 3 errores de fase de cláusula).
  * Módulo de logros alineado a **88 retos** (`quarter-master=22`, `halfway-engineer=44`, `master-sql=88`), sets actualizados con `81, 83, 84, 86, 87, 88` y jerga `pg_temp` eliminada en `dml-operator`.
  * Supabase Cloud: `12_exercise_types.sql`, `02_seed_curriculum.sql` y `sync_supabase_curriculum.py` ejecutados (16 módulos, 88 ejercicios, 264 pistas y 14 logros sincronizados).
  * Backend `test_achievements.py`: **10/10 pasaron**. Frontend `vitest`: **16/16 archivos — 118/118 tests pasaron**. Frontend build: `tsc && vite build` limpio en **7.63s**.
  * Grafo `graphify-out/` actualizado (`python -m graphify update .`: 2,679 nodos, 6,424 aristas, 168 comunidades).

---

### Entrada 87: Auditoría Técnica Integral y Remediación de Seguridad/Estabilidad P0 (`fix/p0-security-hardening`)

* **Fecha:** 25 de Diciembre de 2026
* **Rama de Trabajo:** `fix/p0-security-hardening` → fusionada en `main`
* **Hallazgos P0 Remediados (9/9):**
  1. **`SEC-01` (DoS OOM / Event-loop):** `max_length=16000` en SQL, cursor incremental en `asyncpg` (`4 KB`/celda, `2 MB`/total, `1,000` filas incluyendo `RETURNING`) y validación AST fuera del event loop (`asyncio.to_thread`).
  2. **`SEC-02` (Inyección PostgREST):** Validación regex estricta (`_VERIFICATION_CODE_RE`, `_TRACK_ID_RE`, `_EXERCISE_ID_RE`) y migración de f-strings a `params={}` en `certificates/service.py` y `curriculum/repository.py`.
  3. **`SEC-03` (Bypasses AST / Sandbox):** Bloqueo de `pg_sleep_for`/`pg_sleep_until`, prefijos peligrosos, keys internas de SQLGlot (`currentversion`, `currentdatabase`, `currentuser`, `sessionuser`), `generate_series` solo con literales enteros + cota cartesiana, `exp.Alter` fail-closed, `strip_sql_comments` con anidados/dollar-quote/`E'...'`, aislamiento por contexto `public` vs `interview_saas` y bloqueo de `pg_catalog`/`information_schema`.
  4. **`SEC-04` (JWKS Cache-busting):** `decode_jwt_token_async` vía `asyncio.to_thread`, `timeout=5.0`, caché de `kid` y cooldown de 30s bajo lock en `core/auth.py`.
  5. **`SEC-05` (Certificados PDF/QR):** `PUBLIC_APP_URL` canónica desde servidor (ignora `Origin` y `verify_base_url`), códigos con 64 bits de entropía (`secrets.token_hex(8)`), ReportLab en `asyncio.to_thread` con semáforo (`4`) y rate limit (`30/min`), headers `CSP: default-src 'none'; sandbox`, `nosniff` y `Cache-Control: public, max-age=3600, immutable` en `/qr.svg`.
  6. **`SEC-06` (Entrevistas):** Killswitch de mantenimiento (`503`), `check_rate_limit` (`429`), `get_client_ip` y `concurrency_semaphore` (`503`) en `/interviews/sessions/{id}/run` y `/submit`.
  7. **`DB-01` & `DB-02` (Migración `13_p0_security_hardening.sql`):** `public.handle_new_user()` con `SECURITY DEFINER SET search_path = ''`, sanitización y manejo determinista de colisiones; `REVOKE ALL FROM PUBLIC, anon, authenticated` (incluyendo `TRUNCATE`) y `GRANT SELECT` mínimo en `user_certificates`, `interview_sessions`, `interview_submissions`, `system_operational_state`, `security_audit_logs` y secuencia `security_audit_logs_id_seq`. Aplicada en Supabase Cloud.
  8. **`CI-01` (GitHub Actions):** `.github/workflows/ci.yml` actualizado a `pytest apps/api/tests/ -v` (13 archivos / 155 pruebas), fallo explícito si falta sandbox con `CI=true` en `test_interviews.py`, y `npm audit --omit=dev --audit-level=high` bloqueante.
* **Verificación Ejecutada:**
  * Backend completo: **155/155 pruebas aprobadas (`0` fallidas, `0` errores, `0` omitidas)** en 13 archivos contra Docker PostgreSQL 16 (`83.48s`).
  * Frontend: `typecheck` limpio, **118/118 Vitest** (16 archivos), `vite build` limpio (`2,330` módulos).
  * Re-auditoría post-P0: puntuación global de madurez **`5.65 / 10` → `6.70 / 10` (`+1.05`)**.
  * Pendientes para fases siguientes: **P1** (`SEC-07`, `SEC-08`, `DB-03`, `DB-04`, `OPS-01`, `FE-01`, `FE-02`, `EVAL-01`, `BACK-02`, `SEC-09`, `SEC-10`, `FE-03`) y **P2/P3**.

