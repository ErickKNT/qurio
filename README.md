# Qurio: plataforma interactiva de SQL y analítica relacional

<p align="center">
  <img src="apps/web/public/og-preview.svg" alt="Qurio — Aprende SQL. Piensa en queries." width="820" />
</p>

<p align="center">
  <strong>«Aprende SQL. Piensa en queries.»</strong><br />
  Práctica activa de SQL contra PostgreSQL 16 real en un sandbox aislado, con evaluación semántica de resultados, guías visuales y constancias verificables en PDF y QR.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/PostgreSQL-16-336791?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL 16" />
  <img src="https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python 3.12" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5.7+-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-38BDF8?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS 3.4" />
  <img src="https://img.shields.io/badge/Docker-Sandbox-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker Sandbox" />
  <img src="https://img.shields.io/badge/Backend_Pytest-126%20Tests-3B82F6?style=for-the-badge" alt="Backend Pytest 126 Tests" />
  <img src="https://img.shields.io/badge/Frontend_Vitest-118%2F118%20Passing-22C55E?style=for-the-badge" alt="Frontend Vitest 118/118 Passing" />
  <img src="https://img.shields.io/badge/E2E_Playwright-19%2F19%20Passing-10B981?style=for-the-badge" alt="E2E Playwright 19/19 Passing" />
  <img src="https://img.shields.io/badge/Plan_de_Estudios-88%20Retos%20%2F%20264%20Pistas-6366F1?style=for-the-badge" alt="88 Retos y 264 Pistas" />
  <img src="https://img.shields.io/badge/Security-Hardened%20(RLS%20%2B%20CLS%20%2B%20RPC)-059669?style=for-the-badge" alt="Security Hardened" />
  <img src="https://img.shields.io/badge/License-MIT-amber?style=for-the-badge" alt="MIT License" />
</p>

---

## Tabla de contenidos

- [Qué es Qurio](#qué-es-qurio)
- [Características principales](#características-principales)
- [Arquitectura del sistema](#arquitectura-del-sistema)
  - [Diagrama de arquitectura global](#diagrama-de-arquitectura-global)
  - [Flujo de evaluación semántica](#flujo-de-evaluación-semántica)
- [Estructura del monorepo](#estructura-del-monorepo)
- [El dataset: `Ecommerce_Production_DB`](#el-dataset-ecommerce_production_db)
- [Seguridad del sandbox](#seguridad-del-sandbox)
- [Instalación y puesta en marcha local](#instalación-y-puesta-en-marcha-local)
  - [Prerrequisitos](#prerrequisitos)
  - [1. Clonar el repositorio](#1-clonar-el-repositorio)
  - [2. Iniciar contenedores sandbox y API (Docker)](#2-iniciar-contenedores-sandbox-y-api-docker)
  - [3. Ejecutar la API manualmente con Python (opcional)](#3-ejecutar-la-api-manualmente-con-python-opcional)
  - [4. Configurar y ejecutar el frontend (React + Vite)](#4-configurar-y-ejecutar-el-frontend-react--vite)
  - [5. Ejecutar la suite de pruebas automatizadas](#5-ejecutar-la-suite-de-pruebas-automatizadas)
- [Variables de entorno](#variables-de-entorno)
- [Estándares de ingeniería y sistema de diseño](#estándares-de-ingeniería-y-sistema-de-diseño)
- [Licencia y autoría](#licencia-y-autoría)

---

## Qué es Qurio

Casi todas las plataformas para aprender SQL se quedan en cuestionarios de opción múltiple o validan las respuestas comparando texto con expresiones regulares, lo que hace fallar una consulta válida por un alias distinto o un espacio extra.

Qurio parte de una idea simple: escribir SQL real contra un PostgreSQL real.

En lugar de comparar cadenas de texto, el evaluador ejecuta tu consulta en el sandbox y compara el resultado contra la solución esperada (filas, columnas, tipos de datos, cardinalidad, multiconjuntos con `Counter` y orden cuando el reto lo exige). Si tu query devuelve los datos correctos, pasa la prueba sin importar si usaste mayúsculas, minúsculas o alias propios.

Cada consulta corre dentro de un contenedor Docker con PostgreSQL 16 bajo el rol restringido `readonly_student`, con `statement_timeout = 2000ms`, transacciones de solo lectura y un filtro AST (SQLGlot) más regex en FastAPI. La interfaz sigue el flujo de un cliente SQL de escritorio, adaptada también para tablet y móvil.

---

## Características principales

### Editor de trabajo (Monaco) y modo probar / enviar

El editor usa Monaco (el núcleo de VS Code) con los temas `qurio-dark` y `qurio-light`, autocompletado para palabras clave de PostgreSQL, tablas, columnas reales del esquema y alias. La tipografía es `JetBrains Mono` con ligaduras desactivadas (`fontLigatures: false` y `font-variant-ligatures: none`) para que operadores como `>=`, `<=`, `!=` y `<>` se lean tal cual se teclean.

En las consignas, pistas, solución oficial y guías teóricas, las cláusulas y palabras reservadas se resaltan automáticamente en `JetBrains Mono` (`formatSqlProse` / `highlightSqlBlock`). Además, el flujo de trabajo separa la exploración de la entrega:

- `Probar` (`⌘/Ctrl + Shift + Enter`) ejecuta consultas libres en `/api/v1/playground/execute` sin evaluar ni contar intentos fallidos.
- `Enviar solución` (`⌘/Ctrl + Enter`) corre la evaluación semántica completa contra la solución oficial.
- `Shift + Alt + F` (o el botón de formato) ordena la consulta con `sql-formatter` en estilo PostgreSQL.

### SQL Playground, diagrama ER y paleta `⌘K`

El Playground soporta hasta 6 pestañas simultáneas guardadas en `localStorage`, previsualización de tablas en un clic (`SELECT * FROM ... LIMIT 50;`), plantillas rápidas e historial de ejecución. También incluye un diagrama entidad-relación interactivo (`ErDiagramModal`) con las 10 tablas y 9 llaves foráneas, conectores SVG curvos, zoom y salto directo al editor.

La referencia rápida de PostgreSQL 16 (`/reference`) cubre 30 términos buscables (incluidos `AND/OR` con paréntesis, `IS NULL`, `COUNT(DISTINCT ...)`, `CROSS/SELF JOIN`, `ON CONFLICT` y DDL/DML) y la paleta `⌘K` / `Ctrl+K` permite saltar entre retos, guías, tablas y sintaxis sin soltar el teclado. En móvil, la barra lateral pasa a un drawer deslizable y el Playground divide la pantalla en pestañas (`Tablas`, `Editor SQL`, `Resultados`).

### Visor tabular DataGrid redimensionable

La tabla de resultados numera las filas, muestra tipos inferidos (`VARCHAR`, `INT4`, `DECIMAL`, `TIMESTAMPTZ`, `BOOL`) y marca los valores `NULL` con chips propios. El divisor horizontal entre el editor y los resultados se arrastra entre `28%` y `78%` (guardado en `localStorage`) con un botón para expandir o restaurar al `76%`. En modo Playground con resultados, permite exportar directamente a **CSV (RFC 4180)** y **JSON**; ante errores de ejecución ofrece el botón `Reintentar consulta` sin perder el SQL en edición. Cuando hay diferencias con la salida esperada, la pestaña **Comparativa Semántica** muestra un diagnóstico pedagógico determinista (`diagnostic_code`/`diagnostic_hint`) y tablas de muestra lado a lado resaltando filas discrepantes.

### Mapa curricular, guías y 88 retos

El catálogo tiene 4 rutas, 16 módulos, 88 retos (**69** de escritura, **13** de depuración de errores semánticos y **6** de completación guiada) y 264 pistas progresivas siguiendo las reglas de [`docs/pedagogia/`](./docs/pedagogia/qurio_pedagogical_specification_ai_agent_framework.md) y [`.agents/rules/sql-pedagogy.md`](./.agents/rules/sql-pedagogy.md):

1. **Fundamentos de SQL (`28` retos):** `SELECT`, `WHERE`, operadores lógicos con precedencia `(OR) + AND`, `IS NULL`, `ORDER BY`, agregaciones (`COUNT`, `COUNT(DISTINCT ...)`, `SUM`, `AVG`), `GROUP BY`, `HAVING` y reto integrador de cierre.
2. **SQL relacional (`21` retos):** llaves foráneas, `INNER JOIN`, `LEFT JOIN`, `CROSS JOIN`, `SELF JOIN`, operaciones de conjunto (`UNION`, `INTERSECT`, `EXCEPT`), `COALESCE` y reto integrador de auditoría comercial.
3. **Consultas avanzadas (`21` retos):** subconsultas correlacionadas (`EXISTS` / `NOT EXISTS` y trampa `NOT IN` con `NULL`), `CASE WHEN`, división segura con `NULLIF`, CTEs con `WITH`, fechas analíticas (`DATE_TRUNC` + `INTERVAL`), funciones de ventana (`ROW_NUMBER`, `DENSE_RANK`, `SUM OVER`, `LAG`, marcos `ROWS BETWEEN`) y reto integrador estratégico.
4. **Ingeniería y manipulación de datos (`18` retos, DML y DDL):** `INSERT`, `INSERT INTO ... SELECT`, `UPSERT` (`ON CONFLICT DO UPDATE`), `UPDATE ... FROM`, `DELETE`, `RETURNING`, definición y alteración de tablas (`CREATE TABLE`, `ALTER TABLE`, `DROP TABLE`, `CHECK`, `PK`/`FK`) e índices B-Tree, compuestos y parciales (`CREATE/DROP INDEX` con sonda interna `EXPLAIN` que muestra `Seq Scan → Index Scan`), ejecutados en esquemas temporales `pg_temp` con `ROLLBACK` automático, más reto integrador de optimización.

Cada módulo cuenta con su guía (`ModuleGuideModal`) sobre el orden lógico de ejecución en PostgreSQL 16, diagramas `Entrada → Cláusula → Salida`, ejemplos sin spoilers y errores comunes. El progreso se navega desde un grid Bento 2×2 o desde `LearningRoadmapMap`, que alterna entre un árbol DAG de 16 nodos (`M13 → [M14, M15] → M16`) y un camino en 4 columnas conectado a las estaciones `#01..#88`.

El sistema otorga 14 medallas por hitos (`22`, `44`, `88` retos), racha (`3`, `7` días), latencia (`<5 ms`) y dominio por tema (`JOIN`, `NULL`, `CTEs`, `Window Functions`, `DML`, `DDL`, `Índices`). Tras 2 intentos fallidos se habilita la revelación de la solución oficial (`/api/v1/exercises/{id}/reveal-solution`), acreditando `0 XP` si se resuelve después de verla. En modo invitado, los 3 retos iniciales llevan el badge `Gratis` (y el resto candado `Requiere cuenta`); al avanzar se redirige a cualquier reto gratuito pendiente antes de abrir `GuestTrialCompleteModal` con el conteo real de retos y XP ganado, y el progreso se fusiona al crear cuenta o iniciar sesión.

### Simulador de entrevistas técnicas SQL (`/interviews`)

El simulador cronometrado (v2) evalúa consultas SQL bajo presión en un esquema SaaS B2B aislado (`interview_saas`, con 6 tablas: `cuentas`, `planes`, `suscripciones`, `facturas_saas`, `eventos_uso` y `tickets_soporte` en solo lectura para `readonly_student`).

- **3 niveles por seniority y rotación inteligente:** *Junior* (`30m`), *Mid* (`40m`) y *Senior* (`45m`), con **18 retos exclusivos** (banco rotativo de 6 por nivel que sortea 3 evitando repetir los de la sesión inmediata anterior, persistido con `database/supabase/10_interview_v2_rotation.sql`).
- **Modo examen:** reloj validado en servidor, sin pistas ni solución durante la sesión, bloqueo de `⌘K` y botón *hold-to-confirm* de `1500 ms` para finalizar anticipadamente.
- **Cierre, calidad AST y post-mortem:** auto-cierre al aprobar los 3 retos y reporte final con calificación, tiempo invertido, intentos fallidos, rúbrica de calidad AST (`quality.py`: detección de `SELECT *`, `NOT IN (SELECT ...)` y `DISTINCT + GROUP BY`), solución de referencia y enlaces `Repasar: ...` directos al currículum, persistido en `database/supabase/08_technical_interviews.sql` con RLS.
- **Viewport y móvil:** `InterviewSessionWorkspace` contiene `DataGridResults` dentro del viewport (`100dvh` y `min-h-0`) y en pantallas móviles divide la vista en pestañas apiladas (`Consigna`, `Editor SQL`, `Resultados`) con salto automático a `Resultados` al ejecutar o enviar.

### Constancias en PDF, QR y verificación pública

Las constancias mantienen la paleta oscura (`#080d1d`) con retícula SVG, 4 tarjetas de métricas, firmas vectoriales Bézier, sello `QURIO VERIFIED`, QR escaneable y huella `SHA-256`. El backend genera el PDF A4 con `reportlab` (`GET /api/v1/certificates/{code}/pdf` usando `QrCodeWidget`) y expone el QR SVG en `/qr.svg`.

La ruta pública `/verify/:code` permite validar constancias sin iniciar sesión, añadirlas a LinkedIn (`linkedin.com/profile/add`), copiar un badge HTML o compartirlas en X. Los registros se guardan en `public.user_certificates` con unicidad `(user_id, track_id)` y RLS (`database/supabase/05_certificates.sql`), más respaldo en memoria para entorno local.

### Consola administrativa (`/admin`)

El panel operativo vive en un chunk lazy separado (`vendor-admin`) y exige `app_metadata.role === 'admin'`. Incluye cinco vistas:

- **Operaciones en vivo:** estado del pool `asyncpg`, memoria RSS, RTT al sandbox, `pg_stat_activity` y `pg_cancel_backend`.
- **Usuarios:** directorio, búsqueda, filtros y `UserModerationDrawer` con confirmación en dos pasos.
- **Analítica pedagógica y forense (`SqlDiffViewer`):** revisión de intentos y errores frecuentes.
- **Auditoría AST y seguridad:** registro de consultas bloqueadas.
- **Control del sistema:** killswitches globales o por reto.

Las cuentas admin también habilitan controles de QA para previsualizar constancias con 0% de avance (`qa_preview`), desbloquear pistas al instante y revelar soluciones sin esperar dos fallos. Los filtros y drawers laterales (`UserModerationDrawer`) se adaptan a pantallas móviles (`max-w-full sm:max-w-*`, `100dvh`).

### Autenticación, perfil y temas

El acceso funciona con correo y contraseña o con OAuth de GitHub mediante Supabase Auth (con el botón de Google listo para activarse). Incluye `/auth/confirm` (`verifyOtp`), `/reset-password` (`PASSWORD_RECOVERY`) y validación inline en formularios. En modo invitado, la barra superior y la barra lateral priorizan `Crear cuenta` como acción principal frente a `Iniciar sesión` y ocultan la campana de notificaciones.

La imagen de perfil se sube con recorte y conversión a WebP de `256×256` en `<canvas>` hacia el bucket `avatars` de Supabase Storage (`database/supabase/07_avatar_storage.sql`, sin SVG y con RLS por `auth.uid()`), mediante `UserAvatar` y `AvatarUploader` con restauración al avatar del proveedor OAuth.

Los temas claro y oscuro usan tokens en `:root` y `.dark` calibrados para contraste **WCAG AA** (`--color-content-muted`) con script anti-FOUC. La interfaz incorpora `ErrorBoundary` global, `OnboardingCard` saltable en inicio para usuarios nuevos/invitados, `useFocusTrap` en modales (`Tab`/`Shift+Tab`, `Escape` y retorno de foco), `AccountSecurityCard` (cambio de contraseña inline, cierre de sesión con limpieza automática de historial/pestañas/borradores del Playground y auto-eliminación con *hold-to-confirm* vía `DELETE /api/v1/account/me`), movimiento CSS compuesto (`@starting-style` + `prefers-reduced-motion: reduce`), *skeleton loaders* (`Skeleton`) en cargas asíncronas reales, página 404 con código `SQLSTATE 42P01`, favicon SVG propio y `apps/web/vercel.json` con rewrites SPA y cabeceras HTTP de seguridad para despliegue en Vercel. Los layouts están auditados en `390×844` (iPhone 13 / iOS Safari) con alturas `100dvh` y `overflow: 0` en todas las vistas, incluido el modo Admin. El perfil muestra XP calculado en servidor, racha diaria, mapa de calor de 52 semanas, tarjeta de precisión (`ProfilePrecisionCard`), edición de perfil sin saltos de layout (`EditProfileModal`) e historial paginado (`QueryHistoryModal`).

---

## Arquitectura del sistema

### Diagrama de arquitectura global

```mermaid
flowchart TD
    User["Estudiante / Analista"] -->|"Escribe SQL o explora rutas"| Frontend["Frontend: React 18 + Vite<br/>Atomic Design, Tailwind, Monaco"]

    subgraph ClientLayer["Capa de Cliente Web"]
        Frontend
        Monaco["Monaco Editor<br/>qurio-dark / qurio-light"]
        DataGrid["DataGrid Tabular<br/>Tipos, Diffs y Métricas"]
        CertUI["Constancias PDF y Verify View<br/>Link de LinkedIn y QR"]
    end

    Frontend -->|"Auth y Sesión JWT via GoTrue"| SupabaseAuth["Supabase Auth / JWKS<br/>Claves públicas ES256"]
    Frontend -->|"POST /submit, /execute o /certificates"| Backend["Backend API: FastAPI<br/>Python 3.12, asyncpg, ReportLab"]

    subgraph BackendSecurity["Blindaje de Aplicación en FastAPI"]
        Backend -->|"1. Rate Limiting"| RateLimiter["Limitador de Tasa<br/>Token Bucket por IP/Usuario"]
        RateLimiter -->|"2. Validación JWT"| JWTValidator["Auth Validator<br/>JWKS ES256 y app_metadata"]
        JWTValidator -->|"3. Sanitización AST y Regex"| SecurityFilter["Filtro de Seguridad SQLGlot<br/>Bloqueo DDL y DML destructivo"]
    end

    subgraph SecurityBoundary["Límite de Seguridad del Runner"]
        SecurityFilter -->|"Pool asyncpg timeout 2000ms"| Pool["Pool Asíncrono"]
        Pool -->|"Ejecuta como rol readonly_student"| DockerSandbox["Sandbox Docker PostgreSQL 16<br/>Puerto 5433 - ecommerce_sandbox"]
    end

    DockerSandbox -->|"Resultado del Estudiante"| Evaluator["Motor de Evaluación Semántica<br/>Comparación de conjuntos"]
    DockerSandbox -->|"Resultado Solución Oficial"| Evaluator

    subgraph SupabaseCloud["Persistencia y Reglas en Supabase Cloud"]
        Evaluator -->|"Registro con service_role"| SecureRPC["RPC record_verified_attempt<br/>SECURITY DEFINER y search_path aislado"]
        SecureRPC -->|"Bloqueo SELECT FOR UPDATE"| RowLock["Bloqueo Transaccional de Perfil"]
        RowLock -->|"Anti-duplicidad de XP"| Storage["Tablas Protegidas con RLS y CLS<br/>user_profiles, exercise_attempts, user_certificates"]
    end

    Evaluator -->|"Veredicto, Diffs, XP y Latencia"| Frontend
```

### Flujo de evaluación semántica

```mermaid
sequenceDiagram
    autonumber
    actor U as Estudiante
    participant FE as Frontend Monaco
    participant API as FastAPI Runner
    participant DB as Sandbox PostgreSQL 16
    participant EV as Evaluador Semántico
    participant SB as Supabase Cloud RPC

    U->>FE: Escribe query y presiona Cmd/Ctrl + Enter
    FE->>API: POST /api/v1/exercises/id/submit con Bearer JWT y pistas
    API->>API: Valida Rate Limit y firma JWT ES256 via JWKS
    API->>API: Sanitización AST SQLGlot - Bloqueo DDL/DML y multi-statement
    alt Contiene sentencias destructivas o inyección
        API-->>FE: 400 Bad Request con detalle técnico en terminal
    else Consulta SQL válida
        par Ejecutar consulta del estudiante
            API->>DB: SET statement_timeout = 2000 y query del estudiante
            DB-->>API: Resultado del Estudiante - filas, columnas y tipos
        and Ejecutar solución de referencia
            API->>DB: SET statement_timeout = 2000 y query esperada
            DB-->>API: Resultado Esperado oficial
        end
        API->>EV: Comparar conjuntos - Columnas, Cardinalidad, Tipos y Multiconjunto
        EV-->>API: Veredicto semántico - is_correct, diffs y métricas
        opt Usuario autenticado y consulta aprobada
            API->>SB: RPC record_verified_attempt con sub_jwt y service_role
            Note over SB: Bloqueo transaccional FOR UPDATE<br/>Cálculo proporcional de XP autoritativo<br/>Unicidad estricta en intento PASSED
            SB-->>API: 200 OK con attempt_id, xp_awarded e is_first_passed
        end
        API-->>FE: 200 OK con veredicto estructurado y XP consolidado
        FE->>U: Renderiza DataGrid, DiffResult y estado de aprobación
    end
```

---

## Estructura del monorepo

```text
Qurio/
├── .agents/
│   ├── rules/                  # Reglas permanentes del repositorio (sql-pedagogy.md, critical-sparring.md, human-writing.md)
│   └── skills/                 # Habilidades del repositorio
├── .github/
│   └── workflows/
│       └── ci.yml              # CI automático (backend + postgres:16-alpine, frontend typecheck/test/build)
├── apps/
│   ├── api/                    # Backend FastAPI (Python 3.12)
│   │   ├── app/
│   │   │   ├── core/           # Config, Auth ES256/JWKS, Rate Limit anti-spoofing, System State persistente, Supabase
│   │   │   ├── modules/
│   │   │   │   ├── account/    # Autogestión de cuenta (DELETE /account/me)
│   │   │   │   ├── achievements/ # Catálogo autoritativo de 14 logros y sincronización idempotente
│   │   │   │   ├── admin/      # API /admin/* (Live Ops, Usuarios, Analítica, Forense, Killswitches)
│   │   │   │   ├── certificates/ # Constancias PDF/QR ReportLab, SHA-256, LinkedIn y /verify
│   │   │   │   ├── curriculum/ # Catálogo de 88 ejercicios, 264 pistas y fallback
│   │   │   │   ├── interviews/ # Entrevistas técnicas v2 (18 retos, rotación, quality.py AST)
│   │   │   │   ├── profiles/   # Perfiles públicos compartibles (/u/:slug) y configuración de privacidad
│   │   │   │   └── runner/     # Pool asyncpg, Sandbox pg_temp, sonda EXPLAIN, Evaluador semántico y Seguridad AST
│   │   │   └── main.py         # Punto de entrada FastAPI, CORS restringido, HSTS y docs solo en DEBUG
│   │   ├── tests/              # Suite de pruebas automáticas (Pytest + Asyncio)
│   │   │   ├── test_account.py # Auto-eliminación de cuenta y protección admin
│   │   │   ├── test_achievements.py # Logros, umbrales 22/44/88 y mapeo de retos
│   │   │   ├── test_admin.py
│   │   │   ├── test_auth.py
│   │   │   ├── test_certificates.py # Emisión QA, PDF %PDF-, QR SVG, LinkedIn y bypass Admin
│   │   │   ├── test_evaluator.py
│   │   │   ├── test_integration.py
│   │   │   ├── test_interviews.py   # Simulacros cronometrados, esquema interview_saas y post-mortem
│   │   │   ├── test_profiles.py     # Validación de slugs y DTO público sin PII
│   │   │   ├── test_rate_limit.py
│   │   │   ├── test_schema_consistency.py
│   │   │   ├── test_security.py
│   │   │   └── test_supabase_migration.py
│   │   ├── Dockerfile
│   │   └── requirements.txt    # Incluye reportlab>=4.2.0 para PDF/QR vectoriales
│   │
│   └── web/                    # Frontend React 18 + Vite + TypeScript
│       ├── e2e/                # Suite E2E Playwright (pilot_e2e_suite.mjs, 19 comprobaciones)
│       ├── public/             # favicon.svg y og-preview.svg
│       ├── src/
│       │   ├── components/     # Atomic Design Pragmático
│       │   │   ├── atoms/      # Button, Badge, AdminBadge, TextInput, KbdShortcut, RadioTab,
│       │   │   │               # Select, Skeleton, SplitResizeHandle, UserAvatar
│       │   │   ├── molecules/  # SearchInput, FormField, MetricTile, PedagogyPillarsCard,
│       │   │   │               # MethodologyModal, SqlTransformDiagram, AuthModal, AvatarUploader,
│       │   │   │               # OnboardingCard, AccountSecurityCard, GuestTrialCompleteModal,
│       │   │   │               # InterviewTemplateCard, InterviewTimerBadge, ModuleCompletedModal,
│       │   │   │               # RevealSolutionModal, EditProfileModal, ProfilePrecisionCard,
│       │   │   │               # ProfileBadgesShowcase, QueryHistoryModal, etc.
│       │   │   ├── organisms/  # ErrorBoundary, MonacoEditorPanel, DataGridResults, ExerciseSpecPanel,
│       │   │   │               # DashboardHomeView, ExerciseHeaderBar, DesignSystemShowcase,
│       │   │   │               # LearningRoadmapMap, ErDiagramModal, ModuleGuideModal, SqlReferenceView,
│       │   │   │               # CommandPaletteModal, InterviewsView, InterviewSessionWorkspace,
│       │   │   │               # CertificateModal (+ CertificateShowcase), CertificateVerifyView,
│       │   │   │               # TracksView, SqlPlaygroundView, UserProfileView, NotFoundView,
│       │   │   │               # AdminDashboardView, SidebarNav, TopHeader
│       │   │   └── templates/  # DashboardLayout, WorkspaceLayout
│       │   ├── hooks/          # useAuth, useTheme, useFocusTrap, useAppRouter, useCurriculumState, useExerciseWorkspace, useInterviewSession
│       │   ├── lib/            # api, adminApi, interviewApi, avatar, exportResults, persistence, progress, schemaGraph, moduleGuides, sqlReference, format, routing
│       │   ├── tests/          # 16 archivos Vitest / 118 pruebas (src/tests/ y src/lib/__tests__/)
│       │   ├── types/          # Definiciones estrictas TypeScript
│       │   ├── App.tsx         # Orquestador modular de plantillas, rutas y modales globales
│       │   └── index.css
│       ├── tailwind.config.js
│       ├── vercel.json         # Rewrites SPA para despliegue en Vercel
│       └── vite.config.ts      # Code splitting (vendor-admin, vendor-monaco, vendor-sql-formatter)
│
├── database/
│   ├── sandbox/                # PostgreSQL Sandbox (init.sql, ecommerce_seed.sql e interview_saas_seed.sql)
│   └── supabase/               # Esquemas DDL, catálogo y endurecimiento Supabase Cloud
│       ├── 01_schema.sql
│       ├── 02_seed_curriculum.sql
│       ├── 03_security_hardening.sql
│       ├── 04_admin_rbac.sql
│       ├── 05_certificates.sql # Tabla user_certificates + RLS SELECT
│       ├── 06_humanize_curriculum_copy.sql
│       ├── 07_avatar_storage.sql # Bucket avatars (sin SVG) y políticas RLS
│       ├── 08_technical_interviews.sql # Tablas interview_sessions e interview_submissions con RLS
│       ├── 09_operational_security_persistence.sql # Estado operativo y logs de auditoría AST (solo service_role)
│       ├── 10_interview_v2_rotation.sql # Columna challenge_ids JSONB para rotación de entrevistas v2
│       ├── 11_public_profiles.sql # Perfiles públicos compartibles (/u/:slug)
│       ├── 12_exercise_types.sql # Columna exercise_type (write / debug / complete)
│       ├── rollback_security_hardening.sql
│       └── diagnose_privileges.sql
│
├── docs/                       # PRD, SAD, pedagogía, constancias, auditorías y bitácora
│   ├── audits/
│   ├── constancias/            # DESIGN.md, code.html y screen.png (Terminal Glow Minimal)
│   ├── pedagogia/
│   ├── security/
│   ├── BITACORA.md
│   ├── CURRICULUM_SPEC.md
│   ├── GUIA_EJECUCION_LOCAL.md # Guía paso a paso para levantar la pila local
│   ├── PRD.md
│   └── SAD.md
│
├── graphify-out/               # Grafo de conocimiento estructural del proyecto
├── docker-compose.yml          # Orquestación local (postgres-sandbox + api)
├── AGENTS.md                   # Reglas de ingeniería y Atomic Design
└── README.md                   # Este documento
```

---

## El dataset: `Ecommerce_Production_DB`

El sandbox PostgreSQL contiene una base de datos de comercio electrónico con 10 tablas y 9 relaciones de llave foránea:

| Tabla | Registros | Contenido |
| :--- | :---: | :--- |
| **`clientes`** | 15 | Identificadores, nombres, emails, ciudades, países y fechas de registro. |
| **`categorias`** | 5 | Categorías de catálogo (Laptops, Monitores, Periféricos, Almacenamiento, Mobiliario). |
| **`proveedores`** | 5 | Proveedores internacionales, países de origen y teléfonos de contacto (incluye 1 registro `NULL` para práctica de nulidad). |
| **`productos`** | 15 | Catálogo con precios unitarios, IDs de categoría y proveedor, y existencias. |
| **`pedidos`** | 15 | Órdenes de compra con estados (`completado`, `pendiente`, `cancelado`, `procesando`), montos y fechas. |
| **`detalle_pedidos`** | 24 | Líneas de pedido que vinculan pedidos y productos con cantidades y precios históricos. |
| **`facturas`** | 13 | Comprobantes fiscales con montos totales, estados (`pagada`, `pendiente`, `anulada`) y fechas de emisión. |
| **`pagos`** | 11 | Transacciones vinculadas a facturas, con método (`tarjeta_credito`, `transferencia`, `paypal`), montos, fechas y estados (`aprobado`, `rechazado`). |
| **`almacenes`** | 3 | Ubicaciones físicas de distribución (Madrid, Bilbao, Valencia) con capacidad en m². |
| **`inventario`** | 19 | Existencias físicas por producto y almacén con control de stock y fecha de actualización. |

```mermaid
erDiagram
    clientes ||--o{ pedidos : "realiza"
    pedidos ||--o{ detalle_pedidos : "contiene"
    productos ||--o{ detalle_pedidos : "aparece_en"
    categorias ||--o{ productos : "agrupa"
    proveedores ||--o{ productos : "suministra"
    pedidos ||--o| facturas : "genera"
    facturas ||--o{ pagos : "recibe"
    productos ||--o{ inventario : "se_almacena"
    almacenes ||--o{ inventario : "resguarda"
```

---

## Seguridad del sandbox

Ninguna consulta del usuario toca la base de producción ni tiene salida de red desde el motor de práctica. Las protecciones se dividen en dos capas:

### 1. Aislamiento del sandbox (PostgreSQL en Docker)

- **Contenedor separado:** corre en `postgres:16-alpine`, aislado de las bases de producción y autenticación.
- **Rol `readonly_student` y esquema `pg_temp`:** solo tiene `GRANT SELECT ON ALL TABLES IN SCHEMA public` y `GRANT CONNECT, TEMP ON DATABASE ecommerce_sandbox`, con `REVOKE CREATE ON SCHEMA public FROM PUBLIC`.
- **Modos de ejecución:** las consultas DQL (`read_only`) corren con `SET TRANSACTION READ ONLY`. Las prácticas DML y DDL (`dml` / `ddl`) clonan las 10 tablas en `pg_temp` por transacción (`SET LOCAL transaction_read_only = off`, `lock_timeout = '500ms'`), verifican el resultado y hacen `ROLLBACK`, dejando `public.*` intacto.
- **Límites de recursos:** `statement_timeout = 2000ms`, `work_mem = 16MB` y tope automático de 1,000 filas devueltas.
- **Filtro AST y regex (`security.py`):** valida según el `ExecutionMode` (`read_only`, `dml`, `ddl`) y bloquea sentencias múltiples (`;`), `COPY`, `GRANT`, `REVOKE`, `CREATE FUNCTION`, `CREATE EXTENSION`, `CREATE ROLE`, catálogos internos sensibles PG16 (`pg_stat_activity`, `pg_settings`, `pg_config`, etc.), funciones peligrosas (`pg_sleep`, `pg_terminate_backend`, `dblink`, `pg_read_file`, `current_setting`, `query_to_xml`, `pg_advisory_lock`) y rangos extremos en `generate_series()` (`MAX_GENERATE_SERIES_SPAN = 10_000`), con `strip_sql_comments()` consciente de literales de cadena.

### 2. Backend y Supabase Cloud (Hardening v5.0+)

- **JWT (`auth.py`):** validación asimétrica ES256 (ECDSA P-256) con JWKS de Supabase, comprobando `aud`, `iss` y `exp`; tokens simétricos `HS256` bloqueados por defecto (`ALLOW_HS256_TOKENS=False`).
- **RPC atómica (`public.record_verified_attempt`):** `SECURITY DEFINER` con `SET search_path = ''`, acceso exclusivo para `service_role`, bloqueo `SELECT ... FOR UPDATE` y cálculo de XP en servidor.
- **RLS, CLS e integridad:** los clientes no pueden mutar `exercise_attempts` directamente ni editar `xp` o `level` en `user_profiles`. `user_certificates` aplica RLS por `auth.uid()` y el índice `idx_single_awarded_passed_attempt` evita acreditar el mismo reto dos veces. Killswitches y logs de auditoría AST se persisten en `09_operational_security_persistence.sql` con acceso exclusivo de `service_role`.
- **Rate limiting y cabeceras HTTP:** Token Bucket (`120/min` autenticados, `20/min` invitados) con validación `TRUSTED_PROXIES` anti-spoofing de `X-Forwarded-For` y limpieza periódica en segundo plano; CORS restringido a métodos/cabeceras explícitos, `/docs` y `/redoc` solo con `DEBUG=True`, HSTS bajo HTTPS y cabeceras de endurecimiento en `apps/web/vercel.json`.

---

## Instalación y puesta en marcha local

### Prerrequisitos

- Docker Desktop (con Docker Compose)
- Node.js 18+ y npm
- Python 3.12+ (solo si quieres correr la API o las pruebas fuera de Docker)
- Git

### 1. Clonar el repositorio

```bash
git clone https://github.com/ErickKNT/qurio.git
cd Qurio
```

### 2. Iniciar contenedores sandbox y API (Docker)

Levanta el sandbox PostgreSQL 16 y el backend FastAPI:

```bash
docker compose up -d --build
```

Verifica que ambos contenedores estén activos:

```bash
docker ps --filter "name=qurio-"
```

> **Sandbox PostgreSQL:** `localhost:5433` · DB: `ecommerce_sandbox` · Usuario: `readonly_student` · Password: `student_safe_pass`  
> **API FastAPI:** `http://localhost:8000` · Health: `http://localhost:8000/api/v1/health` · Docs: `http://localhost:8000/docs`

### 3. Ejecutar la API manualmente con Python (opcional)

Si prefieres correr la API fuera de Docker con `--reload`, levanta primero solo el sandbox (`docker compose up -d postgres-sandbox`) y luego:

```bash
cd apps/api

# En Windows (PowerShell):
python -m venv .venv
.venv\Scripts\Activate.ps1

# En Linux / macOS:
python3 -m venv .venv
source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env   # o `cp .env.example .env` en Linux/macOS
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 4. Configurar y ejecutar el frontend (React + Vite)

En otra terminal:

```bash
cd apps/web
npm install
copy .env.example .env   # o `cp .env.example .env` en Linux/macOS
npm run dev
```

La aplicación queda disponible en `http://localhost:5173`.

### 5. Ejecutar la suite de pruebas automatizadas

**Backend (Pytest, 116 pruebas):**
```bash
cd apps/api
pytest tests/ -v
# En Windows con el entorno virtual:
.\.venv\Scripts\pytest.exe tests -v
```

```text
tests/test_achievements.py ......... Logros autoritativos, umbrales 22/44/88 y retos nuevos 81..88
tests/test_admin.py ................ RBAC Admin, Live Ops, Forense, Usuarios, Moderación y Killswitches
tests/test_auth.py ................. JWT ES256, expiración, audiencias e invitados
tests/test_certificates.py ......... Emisión QA Admin, PDF %PDF-, QR SVG, LinkedIn y bypass de solución
tests/test_evaluator.py ............ Comparador semántico, multiconjuntos, NULLs y orden
tests/test_integration.py .......... Endpoints REST, Sandbox Docker y reveal-solution (0 XP)
tests/test_interviews.py ........... Simulacros cronometrados, esquema interview_saas y post-mortem
tests/test_profiles.py ............. Slugs, privacidad y perfil público compartible
tests/test_rate_limit.py ........... Límites por Token Bucket (invitado vs autenticado)
tests/test_schema_consistency.py ... 88 retos, 264 pistas, paridad concept/solution, SQL en sandbox y anti-spoilers
tests/test_security.py ............. Sanitización AST contextual (SQLGlot) para read_only, dml y ddl
tests/test_supabase_migration.py ... Privilegios, CLS, concurrencia y RPC autoritativa
```

**Frontend (Vitest, 118 pruebas en 16 archivos) y build de producción:**
```bash
cd apps/web
npm test
npm run build
```

```text
 ✓ src/lib/__tests__/avatar.test.ts (5 tests)
 ✓ src/lib/__tests__/routing.test.ts (5 tests)
 ✓ src/lib/__tests__/progress.test.ts (12 tests)
 ✓ src/lib/__tests__/supabase.test.ts (4 tests)
 ✓ src/lib/__tests__/persistence.test.ts (10 tests)
 ✓ src/lib/__tests__/achievements.test.ts (8 tests)
 ✓ src/tests/sqlCompleter.test.ts (6 tests)
 ✓ src/tests/skeleton.test.tsx (3 tests)
 ✓ src/tests/workspaceUx.test.tsx (6 tests)
 ✓ src/tests/productTour.test.tsx (6 tests)
 ✓ src/tests/phase26Ux.test.tsx (7 tests)
 ✓ src/tests/pedagogy.test.ts (6 tests)
 ✓ src/tests/interviews.test.tsx (6 tests)
 ✓ src/tests/admin.test.ts (5 tests)
 ✓ src/tests/uxUpgrade.test.tsx (26 tests)
 ✓ src/components/molecules/AchievementToast/__tests__/AchievementToast.test.tsx (3 tests)

 Test Files  16 passed (16) | Tests  118 passed (118)
```

**E2E en navegador real (Playwright, 19 comprobaciones):**

Con el build `apps/web/dist/` generado, la API FastAPI y el sandbox PostgreSQL activos:

```bash
node apps/web/e2e/pilot_e2e_suite.mjs
```

---

## Variables de entorno

### Backend (`apps/api/.env`)

| Variable | Tipo | Valor por defecto | Descripción |
| :--- | :---: | :--- | :--- |
| `API_V1_PREFIX` | String | `/api/v1` | Prefijo de rutas de la API REST. |
| `PROJECT_NAME` | String | `Qurio API` | Nombre del servicio. |
| `CORS_ORIGINS` | JSON List | `["http://localhost:5173", "http://127.0.0.1:5173"]` | Orígenes permitidos para CORS. |
| `CORS_ORIGIN_REGEX` | String | `None` | Regex opcional para orígenes dinámicos (ej. previews de Vercel). |
| `SANDBOX_DB_HOST` | String | `localhost` | Host del contenedor PostgreSQL Sandbox. |
| `SANDBOX_DB_PORT` | Entero | `5433` | Puerto mapeado de Docker. |
| `SANDBOX_DB_NAME` | String | `ecommerce_sandbox` | Nombre de la base de datos de ejercicios. |
| `SANDBOX_DB_USER` | String | `readonly_student` | Rol con permisos estrictos de solo lectura. |
| `SANDBOX_DB_PASSWORD` | String | `student_safe_pass` | Contraseña del rol sandbox. |
| `SANDBOX_STATEMENT_TIMEOUT_MS` | Entero | `2000` | Límite máximo de ejecución por consulta (ms). |
| `SUPABASE_URL` | String | *(Opcional)* | URL del proyecto Supabase Cloud (`https://<id>.supabase.co`). |
| `SUPABASE_ANON_KEY` | String | *(Opcional)* | Clave anónima pública de Supabase. |
| `SUPABASE_SERVICE_ROLE_KEY` | String | *(Privada)* | Clave privilegiada de backend para RPCs, `user_certificates` y Admin API. **Nunca exponer al cliente**. |
| `SUPABASE_JWT_SECRET` | String | *(Opcional)* | Secreto simétrico HMAC para tokens locales de prueba. |
| `SUPABASE_JWKS_URL` | String | *(Auto)* | URL JWKS (`<SUPABASE_URL>/auth/v1/.well-known/jwks.json`). |
| `SUPABASE_JWT_AUDIENCE` | String | `authenticated` | Audiencia esperada del JWT. |
| `SUPABASE_JWT_ISSUER` | String | *(Auto)* | Emisor esperado del JWT (`<SUPABASE_URL>/auth/v1`). |

Si no se configuran las credenciales de Supabase, el backend usa repositorios semilla en memoria.

### Frontend (`apps/web/.env`)

| Variable | Tipo | Valor por defecto | Descripción |
| :--- | :---: | :--- | :--- |
| `VITE_API_BASE_URL` | String | `http://localhost:8000/api/v1` | URL base del backend FastAPI. |
| `VITE_SUPABASE_URL` | String | *(Opcional)* | URL de tu instancia de Supabase. |
| `VITE_SUPABASE_ANON_KEY` | String | *(Pública)* | Clave pública anónima de Supabase. No incluir claves `service_role` en el cliente web. |

---

## Estándares de ingeniería y sistema de diseño

Las reglas del repositorio están definidas en [`AGENTS.md`](./AGENTS.md):

### 1. Atomic Design pragmático
Todo componente reutilizable pertenece a uno de estos cuatro niveles:
- **Átomos (`src/components/atoms/`):** `Button`, `Badge`, `AdminBadge`, `TextInput`, `KbdShortcut`, `RadioTab`, `Select`, `SplitResizeHandle`, `UserAvatar`, `Skeleton`.
- **Moléculas (`src/components/molecules/`):** `AchievementCard`, `AdminMetricTile`, `AuthModal`, `AvatarUploader`, `ConnectionGauge`, `EditProfileModal`, `FormField`, `GuestTrialCompleteModal`, `InterviewChallengeStepper`, `InterviewHistoryTable`, `InterviewTemplateCard`, `InterviewTimerBadge`, `KillswitchToggle`, `MethodologyModal`, `MetricTile`, `ModuleAccordion`, `ModuleCompletedModal`, `PedagogyPillarsCard`, `PrivacyModal`, `ProfileBadgesShowcase`, `ProfilePrecisionCard`, `QueryHistoryModal`, `RevealSolutionModal`, `SchemaTableItem`, `SearchInput`, `SqlDiffViewer`, `SqlTransformDiagram`, `StreakPill`, `TrackCard`, `UserModerationDrawer`.
- **Organismos (`src/components/organisms/`):** `AchievementsView`, `AdminDashboardView`, `AdminUsersPanel`, `AuthConfirmView`, `CertificateModal`, `CertificateShowcase`, `CertificateVerifyView`, `CommandPaletteModal`, `DashboardHomeView`, `DataGridResults`, `DesignSystemShowcase`, `ErDiagramModal`, `ExerciseHeaderBar`, `ExerciseSpecPanel`, `InterviewPostMortemView`, `InterviewSessionWorkspace`, `InterviewsLobbyView`, `InterviewsView`, `LearningRoadmapMap`, `ModuleGuideModal`, `MonacoEditorPanel`, `NotFoundView`, `ResetPasswordView`, `SidebarNav`, `SqlPlaygroundView`, `SqlReferenceView`, `TopHeader`, `TracksView`, `UserProfileView`.
- **Plantillas (`src/components/templates/`):** `DashboardLayout`, `WorkspaceLayout`.

### 2. Paleta *Terminal Glow Minimal*
- **Modo oscuro:** fondo `#080d1d` / `#0e1323`, superficies `#161b2b` / `#25293a`, bordes `#2f3446` / `#464554`.
- **Modo claro:** fondo `#F8FAFC`, superficies `#FFFFFF` / `#F1F5F9`, bordes `#E2E8F0`.
- **Acentos:** Cyan `#7bd0ff`, Índigo `#8083ff` / `#c0c1ff`, Esmeralda `#4ae176`, Ámbar `#F59E0B`, Error `#ffb4ab`.
- **Tipografía:** `Inter` / `Plus Jakarta Sans` en interfaz y `JetBrains Mono` (sin ligaduras) para SQL, latencias, tipos de datos y atajos.

---

## Licencia y autoría

Desarrollado por [Erick KNT](https://github.com/ErickKNT/qurio) (`erickipn14@gmail.com`).  
Distribuido bajo licencia MIT.
