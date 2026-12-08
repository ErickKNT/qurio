# Declaración de Intención: Módulo de Entrevistas Técnicas (v1)

**Fecha:** 2026-11-27  
**Estado:** Confirmado  
**Metodología:** `interview-me` → `spec-driven-development`  

---

## 1. Declaración de Intención (`Statement of Intent`)

* **Outcome:** Simulador cronometrado y 100% determinista de entrevistas técnicas de SQL en Qurio con **3 simulacros por seniority** (*Junior*, *Mid*, *Senior*; 3 retos exclusivos por sesión = **9 casos nuevos**) sobre un esquema nuevo de 6 tablas de dominio **SaaS B2B** (`interview_saas`), con navegación libre entre retos, veredicto semántico inmediato por reto y un reporte post-mortem con métricas y soluciones de referencia al finalizar.
* **User:** Estudiantes y candidatos autenticados de Qurio que se preparan para pruebas técnicas reales de SQL, sin candados por avance previo en las rutas del plan de estudios (los invitados requieren iniciar sesión para persistir el simulacro).
* **Why now:** Con el plan de estudios de 80 retos, el evaluador semántico en PostgreSQL 16 y el sistema de perfiles estabilizados, el simulador bajo presión de tiempo y sobre un esquema desconocido es el siguiente diferenciador clave alineado con [`docs/product/QURIO_PRODUCT_BUSINESS_BLUEPRINT.md`](../product/QURIO_PRODUCT_BUSINESS_BLUEPRINT.md).
* **Success:** Un usuario autenticado puede iniciar un simulacro con reloj controlado en servidor, resolver los 3 retos con validación semántica inmediata (sin pistas, solución ni glosario), recuperar la sesión si recarga la página, y al entregar o agotarse el tiempo consultar su reporte post-mortem y su historial de simulacros persistido en Supabase.
* **Constraint:** Reutilizar el PostgreSQL 16 Sandbox actual (Docker, 512MB RAM, solo lectura `SELECT` sobre el esquema aislado `interview_saas`, `statement_timeout = 2000ms`), cero dependencias/costos de LLM, cumplimiento estricto de Atomic Design Pragmático ([`AGENTS.md`](../../AGENTS.md)) y cero mutaciones destructivas en Supabase Cloud.
* **Out of scope:** Entrevistador conversacional o feedback con IA/LLM, múltiples esquemas distintos por entrevista en v1, modo examen ciego, retos DML/DDL en entrevistas, constancias PDF exclusivas de entrevistas, XP repetible (anti *XP farming*), y paywall/cobros de Qurio Plus.
