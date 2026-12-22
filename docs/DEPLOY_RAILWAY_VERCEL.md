# Guía de Despliegue: Railway (`postgres-sandbox` + `qurio-api`) + Vercel (`apps/web`)

Arquitectura de producción para pruebas y operación inicial:

- **Frontend (`apps/web`):** Vercel (SPA estática con HTTPS y headers de seguridad en `apps/web/vercel.json`).
- **API (`apps/api`):** Railway (contenedor FastAPI con HTTPS público).
- **Sandbox SQL (`database/sandbox`):** Railway (contenedor `postgres:16-alpine` **privado**, accesible únicamente dentro de la red interna de Railway).
- **Auth, Perfil, Progreso y Storage:** Supabase Cloud.

---

## 1. Crear proyecto en Railway y desplegar `postgres-sandbox`

1. En [railway.app](https://railway.app), crea un **New Project** vacío.
2. Haz clic en **+ Create** → **GitHub Repo** y selecciona el repositorio de **Qurio**.
3. Renombra el servicio a `postgres-sandbox` y entra a **Settings**:
   - **Root Directory:** `database/sandbox`
   - **Builder:** Dockerfile (detecta automáticamente `database/sandbox/Dockerfile`)
   - **Networking:** **NO** generes dominio público ni TCP proxy. El sandbox debe permanecer privado.
4. En la pestaña **Variables**, define:

| Variable | Valor |
| :--- | :--- |
| `POSTGRES_DB` | `ecommerce_sandbox` |
| `POSTGRES_USER` | `postgres` |
| `POSTGRES_PASSWORD` | `<clave-admin-fuerte-generada>` |
| `SANDBOX_DB_PASSWORD` | `<clave-student-fuerte-generada>` |

5. Despliega el servicio. Al iniciar por primera vez, el contenedor ejecuta `01_init.sql`, `02_ecommerce_seed.sql`, `03_interview_saas_seed.sql` y `04_override_student_password.sh` (que reemplaza la contraseña de desarrollo de `readonly_student` por `SANDBOX_DB_PASSWORD`).

---

## 2. Desplegar `qurio-api` en el mismo proyecto de Railway

1. En el mismo proyecto de Railway, haz clic en **+ Create** → **GitHub Repo** y selecciona el mismo repositorio de **Qurio**.
2. Renombra el servicio a `qurio-api` y entra a **Settings**:
   - **Root Directory:** `apps/api`
   - Railway detectará `apps/api/railway.toml` y `apps/api/Dockerfile` automáticamente (healthcheck en `/api/v1/health`).
3. En **Settings → Networking**, haz clic en **Generate Domain** para obtener la URL HTTPS pública (ejemplo: `https://qurio-api-production.up.railway.app`).
4. En la pestaña **Variables**, define:

| Variable | Valor |
| :--- | :--- |
| `SANDBOX_DB_HOST` | `${{postgres-sandbox.RAILWAY_PRIVATE_DOMAIN}}` |
| `SANDBOX_DB_PORT` | `5432` |
| `SANDBOX_DB_NAME` | `ecommerce_sandbox` |
| `SANDBOX_DB_USER` | `readonly_student` |
| `SANDBOX_DB_PASSWORD` | `<la-misma-clave-student-del-paso-1>` |
| `SUPABASE_URL` | `https://<tu-proyecto>.supabase.co` |
| `SUPABASE_ANON_KEY` | `<tu-supabase-anon-key>` |
| `SUPABASE_SERVICE_ROLE_KEY` | `<tu-supabase-service-role-key>` |
| `CORS_ORIGINS` | `["https://tu-proyecto.vercel.app"]` |
| `TRUSTED_PROXIES` | `["*"]` |
| `DEBUG` | `false` |

> **Nota sobre `CORS_ORIGINS`:** Usa formato JSON válido (comillas dobles y corchetes). Si aún no tienes la URL definitiva de Vercel, puedes actualizarla después de completar el paso 4.

---

## 3. Verificar la API y la conexión al Sandbox

Abre en el navegador o ejecuta:

```bash
curl https://<tu-api>.up.railway.app/api/v1/health
```

Respuesta esperada:

```json
{
  "status": "healthy",
  "sandbox_database": "connected",
  "error": null
}
```

---

## 4. Desplegar `apps/web` en Vercel

1. En [vercel.com](https://vercel.com), importa el mismo repositorio de **Qurio**.
2. Configura el proyecto:
   - **Root Directory:** `apps/web`
   - **Framework Preset:** `Vite`
3. En **Environment Variables**, define:

| Variable | Valor |
| :--- | :--- |
| `VITE_SUPABASE_URL` | `https://<tu-proyecto>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `<tu-supabase-anon-key>` |
| `VITE_API_BASE_URL` | `https://<tu-api>.up.railway.app/api/v1` |

4. Despliega. Una vez obtenida la URL (`https://tu-proyecto.vercel.app`), confirma que coincida exactamente con `CORS_ORIGINS` en el servicio `qurio-api` de Railway (sin barra diagonal final).

---

## 5. Actualizar URLs de autenticación en Supabase

En **Supabase Dashboard → Authentication → URL Configuration**:

- **Site URL:** `https://tu-proyecto.vercel.app`
- **Redirect URLs:** agrega `https://tu-proyecto.vercel.app/**`

Esto garantiza que el login con OAuth (GitHub/Google), la confirmación de correo y la recuperación de contraseña redirijan correctamente a tu despliegue en Vercel.

---

## 6. Control de gasto en Railway

En **Railway → Workspace Settings → Billing / Usage**, configura un **Usage Limit** (por ejemplo, **$10 USD/mes**) para evitar cobros inesperados ante picos de tráfico o abuso.
