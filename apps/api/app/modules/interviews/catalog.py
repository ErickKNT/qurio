from dataclasses import dataclass
from typing import Dict, List

from app.modules.interviews.schemas import InterviewSeniority, InterviewTemplateSummary


@dataclass(frozen=True)
class InterviewChallengeDefinition:
    id: str
    order: int
    title: str
    prompt: str
    skill_tag: str
    expected_columns: List[str]
    check_order: bool
    solution_query: str
    explanation: str
    recommended_track_slug: str = "relational-sql"
    recommended_module_label: str = "Uniones y Relaciones SQL"


@dataclass(frozen=True)
class InterviewTemplateDefinition:
    id: str
    title: str
    seniority: InterviewSeniority
    description: str
    duration_minutes: int
    skills: List[str]
    challenges: List[InterviewChallengeDefinition]
    session_challenge_count: int = 3


INTERVIEW_TEMPLATES: List[InterviewTemplateDefinition] = [
    InterviewTemplateDefinition(
        id="junior-sql",
        title="SQL Fundamentals & Joins (Junior)",
        seniority="Junior",
        description=(
            "Simulacro orientado a perfiles Junior / Analista Jr: filtros con lógica trivalente (IS NULL), "
            "agregaciones con HAVING y anti-joins con LEFT JOIN sobre el esquema SaaS B2B."
        ),
        duration_minutes=30,
        skills=["INNER JOIN", "IS NULL", "GROUP BY + HAVING", "LEFT JOIN Anti-Join"],
        challenges=[
            InterviewChallengeDefinition(
                id="int-jr-01",
                order=1,
                title="Cuentas Enterprise activas sin Account Manager",
                skill_tag="JOIN + IS NULL",
                expected_columns=["cuenta_id", "nombre_empresa", "pais", "asientos_contratados"],
                check_order=True,
                prompt=(
                    "Operaciones necesita auditar cuentas corporativas que aún no tienen un responsable asignado. "
                    "Muestra `cuenta_id`, `nombre_empresa`, `pais` y `asientos_contratados` de las cuentas del "
                    "segmento `'enterprise'` cuya suscripción esté `'activa'` y cuyo `account_manager` sea `NULL`. "
                    "Ordena por `cuenta_id` ascendente."
                ),
                solution_query=(
                    "SELECT c.cuenta_id, c.nombre_empresa, c.pais, s.asientos_contratados\n"
                    "FROM cuentas c\n"
                    "INNER JOIN suscripciones s ON s.cuenta_id = c.cuenta_id\n"
                    "WHERE c.segmento = 'enterprise'\n"
                    "  AND s.estado = 'activa'\n"
                    "  AND c.account_manager IS NULL\n"
                    "ORDER BY c.cuenta_id ASC;"
                ),
                explanation=(
                    "Se cruza `cuentas` con `suscripciones` filtrando `segmento = 'enterprise'`, `estado = 'activa'` "
                    "y `account_manager IS NULL` (nunca `= NULL` por lógica trivalente)."
                ),
                recommended_track_slug="sql-foundations",
                recommended_module_label="Filtrado WHERE y NULL",
            ),
            InterviewChallengeDefinition(
                id="int-jr-02",
                order=2,
                title="Ingresos cobrados por industria y segmento",
                skill_tag="JOIN + GROUP BY + HAVING",
                expected_columns=["industria", "segmento", "total_cobrado"],
                check_order=True,
                prompt=(
                    "Finanzas solicita el ingreso real por vertical de negocio. Calcula `total_cobrado` "
                    "(suma de `monto`) únicamente de facturas con `estado_cobro = 'pagada'`, agrupando por "
                    "`industria` y `segmento`. Incluye solo los grupos cuyo `total_cobrado` sea estrictamente "
                    "mayor a `2000`. Ordena por `total_cobrado` descendente y desempata por `industria` ascendente y `segmento` ascendente."
                ),
                solution_query=(
                    "SELECT c.industria, c.segmento, SUM(f.monto) AS total_cobrado\n"
                    "FROM cuentas c\n"
                    "INNER JOIN suscripciones s ON s.cuenta_id = c.cuenta_id\n"
                    "INNER JOIN facturas_saas f ON f.suscripcion_id = s.suscripcion_id\n"
                    "WHERE f.estado_cobro = 'pagada'\n"
                    "GROUP BY c.industria, c.segmento\n"
                    "HAVING SUM(f.monto) > 2000\n"
                    "ORDER BY total_cobrado DESC, c.industria ASC, c.segmento ASC;"
                ),
                explanation=(
                    "El filtro `estado_cobro = 'pagada'` va en `WHERE` antes de agrupar, mientras que la condición "
                    "sobre el agregado (`SUM(f.monto) > 2000`) va en `HAVING`."
                ),
                recommended_track_slug="sql-foundations",
                recommended_module_label="Agregación y HAVING",
            ),
            InterviewChallengeDefinition(
                id="int-jr-03",
                order=3,
                title="Cuentas activas sin tickets críticos",
                skill_tag="LEFT JOIN Anti-Join",
                expected_columns=["cuenta_id", "nombre_empresa", "segmento"],
                check_order=True,
                prompt=(
                    "Customer Success quiere identificar cuentas saludables sin incidentes graves. Lista `cuenta_id`, "
                    "`nombre_empresa` y `segmento` de las cuentas con suscripción `'activa'` que NO hayan registrado "
                    "ningún ticket de soporte con `prioridad = 'critica'` (sin importar su estado). "
                    "Ordena por `cuenta_id` ascendente."
                ),
                solution_query=(
                    "SELECT c.cuenta_id, c.nombre_empresa, c.segmento\n"
                    "FROM cuentas c\n"
                    "INNER JOIN suscripciones s ON s.cuenta_id = c.cuenta_id\n"
                    "LEFT JOIN tickets_soporte t\n"
                    "  ON t.cuenta_id = c.cuenta_id AND t.prioridad = 'critica'\n"
                    "WHERE s.estado = 'activa'\n"
                    "  AND t.ticket_id IS NULL\n"
                    "ORDER BY c.cuenta_id ASC;"
                ),
                explanation=(
                    "La condición `t.prioridad = 'critica'` debe ir en el `ON` del `LEFT JOIN` para no descartar "
                    "cuentas que solo tienen tickets de prioridad baja o media antes de verificar `t.ticket_id IS NULL`."
                ),
                recommended_track_slug="relational-sql",
                recommended_module_label="LEFT JOIN y Detección de Ausencias",
            ),
            InterviewChallengeDefinition(
                id="int-jr-04",
                order=4,
                title="Planes con mayor volumen de asientos activos",
                skill_tag="INNER JOIN + GROUP BY",
                expected_columns=["plan_id", "nombre_plan", "total_asientos"],
                check_order=True,
                prompt=(
                    "El equipo de producto quiere medir la demanda real por nivel de plan. Muestra `plan_id`, "
                    "`nombre_plan` y `total_asientos` (suma de `asientos_contratados`) considerando únicamente "
                    "suscripciones con `estado = 'activa'`. Ordena por `total_asientos` descendente y desempata "
                    "por `plan_id` ascendente."
                ),
                solution_query=(
                    "SELECT p.plan_id, p.nombre_plan, SUM(s.asientos_contratados) AS total_asientos\n"
                    "FROM planes p\n"
                    "INNER JOIN suscripciones s ON s.plan_id = p.plan_id\n"
                    "WHERE s.estado = 'activa'\n"
                    "GROUP BY p.plan_id, p.nombre_plan\n"
                    "ORDER BY total_asientos DESC, p.plan_id ASC;"
                ),
                explanation=(
                    "Se filtran suscripciones activas antes de agrupar por `plan_id` y `nombre_plan`, sumando "
                    "los asientos contratados con desempate determinista por `plan_id`."
                ),
                recommended_track_slug="relational-sql",
                recommended_module_label="INNER JOIN y Agregación",
            ),
            InterviewChallengeDefinition(
                id="int-jr-05",
                order=5,
                title="Tickets de soporte aún sin resolver por prioridad",
                skill_tag="IS NULL + GROUP BY",
                expected_columns=["prioridad", "tickets_abiertos"],
                check_order=True,
                prompt=(
                    "Soporte necesita priorizar su cola actual. Cuenta cuántos tickets aún no tienen fecha de "
                    "resolución (`resuelto_en IS NULL`) agrupados por `prioridad`, mostrando las columnas "
                    "`prioridad` y `tickets_abiertos`. Ordena por `tickets_abiertos` descendente y desempata "
                    "por `prioridad` ascendente."
                ),
                solution_query=(
                    "SELECT prioridad, COUNT(*) AS tickets_abiertos\n"
                    "FROM tickets_soporte\n"
                    "WHERE resuelto_en IS NULL\n"
                    "GROUP BY prioridad\n"
                    "ORDER BY tickets_abiertos DESC, prioridad ASC;"
                ),
                explanation=(
                    "Filtrar `resuelto_en IS NULL` con `WHERE` antes de `GROUP BY` identifica los tickets "
                    "pendientes sin depender de la etiqueta de estado."
                ),
                recommended_track_slug="sql-foundations",
                recommended_module_label="Filtrado WHERE y Agregación",
            ),
            InterviewChallengeDefinition(
                id="int-jr-06",
                order=6,
                title="Cuentas activas sin eventos de uso registrados",
                skill_tag="LEFT JOIN Anti-Join",
                expected_columns=["cuenta_id", "nombre_empresa", "segmento"],
                check_order=True,
                prompt=(
                    "Para prevenir cancelaciones tempranas, identifica cuentas con suscripción `'activa'` que "
                    "no tengan ningún registro en `eventos_uso`. Muestra `cuenta_id`, `nombre_empresa` y "
                    "`segmento`, ordenados por `cuenta_id` ascendente."
                ),
                solution_query=(
                    "SELECT c.cuenta_id, c.nombre_empresa, c.segmento\n"
                    "FROM cuentas c\n"
                    "INNER JOIN suscripciones s ON s.cuenta_id = c.cuenta_id\n"
                    "LEFT JOIN eventos_uso e ON e.cuenta_id = c.cuenta_id\n"
                    "WHERE s.estado = 'activa'\n"
                    "  AND e.evento_id IS NULL\n"
                    "ORDER BY c.cuenta_id ASC;"
                ),
                explanation=(
                    "El patrón anti-join (`LEFT JOIN` + `WHERE e.evento_id IS NULL`) detecta cuentas activas "
                    "sin ninguna actividad registrada en el producto."
                ),
                recommended_track_slug="relational-sql",
                recommended_module_label="LEFT JOIN y Detección de Ausencias",
            ),
        ],
    ),
    InterviewTemplateDefinition(
        id="mid-analytics",
        title="Product & Revenue Analytics (Mid)",
        seniority="Mid",
        description=(
            "Simulacro de nivel Mid: reglas de negocio con CASE WHEN, métricas de cobranza con agregación "
            "condicional y rankings particionados con Window Functions."
        ),
        duration_minutes=40,
        skills=["CASE WHEN", "Agregación Condicional", "NULLIF / ROUND", "CTEs", "DENSE_RANK()"],
        challenges=[
            InterviewChallengeDefinition(
                id="int-mid-01",
                order=1,
                title="Cuentas con sobreuso o alerta de asientos",
                skill_tag="Aritmética + CASE WHEN",
                expected_columns=["cuenta_id", "nombre_empresa", "nombre_plan", "asientos_contratados", "limite_asientos", "estado_capacidad"],
                check_order=True,
                prompt=(
                    "Para las suscripciones en estado `'activa'`, evalúa su consumo frente al `limite_asientos` del plan. "
                    "Muestra `cuenta_id`, `nombre_empresa`, `nombre_plan`, `asientos_contratados`, `limite_asientos` y "
                    "una columna calculada `estado_capacidad`: `'Sobreuso'` si `asientos_contratados > limite_asientos`, "
                    "`'Alerta'` si el uso es mayor o igual al 85% del límite, o `'Normal'` en otro caso. "
                    "Incluye únicamente cuentas en `'Sobreuso'` o `'Alerta'`, ordenadas por `cuenta_id` ascendente."
                ),
                solution_query=(
                    "SELECT\n"
                    "    c.cuenta_id,\n"
                    "    c.nombre_empresa,\n"
                    "    p.nombre_plan,\n"
                    "    s.asientos_contratados,\n"
                    "    p.limite_asientos,\n"
                    "    CASE\n"
                    "        WHEN s.asientos_contratados > p.limite_asientos THEN 'Sobreuso'\n"
                    "        WHEN s.asientos_contratados >= p.limite_asientos * 0.85 THEN 'Alerta'\n"
                    "        ELSE 'Normal'\n"
                    "    END AS estado_capacidad\n"
                    "FROM cuentas c\n"
                    "INNER JOIN suscripciones s ON s.cuenta_id = c.cuenta_id\n"
                    "INNER JOIN planes p ON p.plan_id = s.plan_id\n"
                    "WHERE s.estado = 'activa'\n"
                    "  AND s.asientos_contratados >= p.limite_asientos * 0.85\n"
                    "ORDER BY c.cuenta_id ASC;"
                ),
                explanation=(
                    "El orden de las ramas `CASE WHEN` evalúa primero el sobreuso estricto (`> limite_asientos`) y "
                    "luego el umbral de alerta (`>= limite_asientos * 0.85`)."
                ),
                recommended_track_slug="advanced-queries",
                recommended_module_label="Expresiones Condicionales (CASE)",
            ),
            InterviewChallengeDefinition(
                id="int-mid-02",
                order=2,
                title="Tasa de éxito de cobro y monto fallido por mes",
                skill_tag="Agregación Condicional + ROUND",
                expected_columns=["periodo_mes", "total_facturas", "tasa_exito_pct", "monto_fallido"],
                check_order=True,
                prompt=(
                    "Para cada `periodo_mes` en `facturas_saas`, calcula: `total_facturas`, `tasa_exito_pct` "
                    "(porcentaje de facturas `'pagada'` sobre el total del mes redondeado a 2 decimales con `ROUND`), "
                    "y `monto_fallido` (suma de `monto` de facturas `'fallida'`, o `0` si no hubo fallidas). "
                    "Ordena cronológicamente por `periodo_mes` ascendente."
                ),
                solution_query=(
                    "SELECT\n"
                    "    periodo_mes,\n"
                    "    COUNT(*) AS total_facturas,\n"
                    "    ROUND(\n"
                    "        100.0 * COUNT(*) FILTER (WHERE estado_cobro = 'pagada') / NULLIF(COUNT(*), 0),\n"
                    "        2\n"
                    "    ) AS tasa_exito_pct,\n"
                    "    COALESCE(SUM(CASE WHEN estado_cobro = 'fallida' THEN monto ELSE 0 END), 0) AS monto_fallido\n"
                    "FROM facturas_saas\n"
                    "GROUP BY periodo_mes\n"
                    "ORDER BY periodo_mes ASC;"
                ),
                explanation=(
                    "`COUNT(*) FILTER (WHERE ...)` junto con `100.0 / NULLIF(COUNT(*), 0)` evita división entera y "
                    "posibles divisiones por cero, mientras `ROUND(..., 2)` asegura precisión de 2 decimales."
                ),
                recommended_track_slug="advanced-queries",
                recommended_module_label="Agregación Condicional y ROUND",
            ),
            InterviewChallengeDefinition(
                id="int-mid-03",
                order=3,
                title="Top 2 cuentas por facturación pagada en cada segmento",
                skill_tag="CTE + DENSE_RANK()",
                expected_columns=["segmento", "cuenta_id", "nombre_empresa", "total_pagado", "ranking"],
                check_order=True,
                prompt=(
                    "Identifica las 2 cuentas con mayor facturación `'pagada'` dentro de cada `segmento`. "
                    "Muestra `segmento`, `cuenta_id`, `nombre_empresa`, `total_pagado` y `ranking` usando `DENSE_RANK()` "
                    "particionado por `segmento`. Incluye únicamente registros con `ranking <= 2` y ordena por "
                    "`segmento` ascendente, `ranking` ascendente y `cuenta_id` ascendente."
                ),
                solution_query=(
                    "WITH facturacion_cuenta AS (\n"
                    "    SELECT\n"
                    "        c.segmento,\n"
                    "        c.cuenta_id,\n"
                    "        c.nombre_empresa,\n"
                    "        SUM(f.monto) AS total_pagado\n"
                    "    FROM cuentas c\n"
                    "    INNER JOIN suscripciones s ON s.cuenta_id = c.cuenta_id\n"
                    "    INNER JOIN facturas_saas f ON f.suscripcion_id = s.suscripcion_id\n"
                    "    WHERE f.estado_cobro = 'pagada'\n"
                    "    GROUP BY c.segmento, c.cuenta_id, c.nombre_empresa\n"
                    "),\n"
                    "rankeadas AS (\n"
                    "    SELECT\n"
                    "        segmento,\n"
                    "        cuenta_id,\n"
                    "        nombre_empresa,\n"
                    "        total_pagado,\n"
                    "        DENSE_RANK() OVER (PARTITION BY segmento ORDER BY total_pagado DESC) AS ranking\n"
                    "    FROM facturacion_cuenta\n"
                    ")\n"
                    "SELECT segmento, cuenta_id, nombre_empresa, total_pagado, ranking\n"
                    "FROM rankeadas\n"
                    "WHERE ranking <= 2\n"
                    "ORDER BY segmento ASC, ranking ASC, cuenta_id ASC;"
                ),
                explanation=(
                    "Primero se agrega el monto pagado por cuenta en una CTE, luego se calcula `DENSE_RANK()` "
                    "particionado por `segmento` y finalmente se filtra `ranking <= 2` en la consulta externa."
                ),
                recommended_track_slug="advanced-queries",
                recommended_module_label="CTEs y Funciones de Ventana",
            ),
            InterviewChallengeDefinition(
                id="int-mid-04",
                order=4,
                title="Tiempo promedio de resolución de tickets por prioridad",
                skill_tag="Fechas + EXTRACT + ROUND",
                expected_columns=["prioridad", "promedio_horas"],
                check_order=True,
                prompt=(
                    "Calcula el tiempo promedio en horas que toma resolver tickets con `estado = 'resuelto'` "
                    "y `resuelto_en IS NOT NULL`, agrupados por `prioridad`. Redondea `promedio_horas` a 2 "
                    "decimales con `ROUND`. Ordena por `promedio_horas` ascendente y desempata por `prioridad` ascendente."
                ),
                solution_query=(
                    "SELECT\n"
                    "    prioridad,\n"
                    "    ROUND(AVG(EXTRACT(EPOCH FROM (resuelto_en - creado_en)) / 3600.0)::numeric, 2) AS promedio_horas\n"
                    "FROM tickets_soporte\n"
                    "WHERE estado = 'resuelto'\n"
                    "  AND resuelto_en IS NOT NULL\n"
                    "GROUP BY prioridad\n"
                    "ORDER BY promedio_horas ASC, prioridad ASC;"
                ),
                explanation=(
                    "`EXTRACT(EPOCH FROM (resuelto_en - creado_en)) / 3600.0` convierte el intervalo a horas "
                    "numéricas para promediar con precisión y redondear con `ROUND(..., 2)`."
                ),
                recommended_track_slug="sql-foundations",
                recommended_module_label="Agregación y Funciones Numéricas",
            ),
            InterviewChallengeDefinition(
                id="int-mid-05",
                order=5,
                title="Resumen de cobranza pagada vs fallida por plan",
                skill_tag="Agregación Condicional + JOIN",
                expected_columns=["plan_id", "nombre_plan", "monto_pagado", "facturas_fallidas"],
                check_order=True,
                prompt=(
                    "Finanzas desea comparar ingresos efectivos frente a cobros fallidos por plan. "
                    "Muestra `plan_id`, `nombre_plan`, `monto_pagado` (suma de `monto` de facturas `'pagada'`, "
                    "o `0` si no hay) y `facturas_fallidas` (cantidad de facturas `'fallida'`). "
                    "Ordena por `monto_pagado` descendente y desempata por `plan_id` ascendente."
                ),
                solution_query=(
                    "SELECT\n"
                    "    p.plan_id,\n"
                    "    p.nombre_plan,\n"
                    "    COALESCE(SUM(CASE WHEN f.estado_cobro = 'pagada' THEN f.monto ELSE 0 END), 0) AS monto_pagado,\n"
                    "    COUNT(*) FILTER (WHERE f.estado_cobro = 'fallida') AS facturas_fallidas\n"
                    "FROM planes p\n"
                    "INNER JOIN suscripciones s ON s.plan_id = p.plan_id\n"
                    "INNER JOIN facturas_saas f ON f.suscripcion_id = s.suscripcion_id\n"
                    "GROUP BY p.plan_id, p.nombre_plan\n"
                    "ORDER BY monto_pagado DESC, p.plan_id ASC;"
                ),
                explanation=(
                    "La agregación condicional permite calcular simultáneamente el monto cobrado y el conteo "
                    "de fallos por plan en una sola pasada sobre `facturas_saas`."
                ),
                recommended_track_slug="advanced-queries",
                recommended_module_label="Expresiones CASE y Agregación Condicional",
            ),
            InterviewChallengeDefinition(
                id="int-mid-06",
                order=6,
                title="Último evento registrado por cuenta",
                skill_tag="CTE + ROW_NUMBER()",
                expected_columns=["cuenta_id", "nombre_empresa", "tipo_evento", "fecha_evento"],
                check_order=True,
                prompt=(
                    "Para cada cuenta con al menos un evento en `eventos_uso`, obtén su evento más reciente "
                    "usando `ROW_NUMBER()` particionado por `cuenta_id` y ordenado por `fecha_evento DESC, evento_id DESC`. "
                    "Muestra `cuenta_id`, `nombre_empresa`, `tipo_evento` y `fecha_evento`, ordenados por `cuenta_id` ascendente."
                ),
                solution_query=(
                    "WITH eventos_rankeados AS (\n"
                    "    SELECT\n"
                    "        e.cuenta_id,\n"
                    "        c.nombre_empresa,\n"
                    "        e.tipo_evento,\n"
                    "        e.fecha_evento,\n"
                    "        ROW_NUMBER() OVER (\n"
                    "            PARTITION BY e.cuenta_id\n"
                    "            ORDER BY e.fecha_evento DESC, e.evento_id DESC\n"
                    "        ) AS rn\n"
                    "    FROM eventos_uso e\n"
                    "    INNER JOIN cuentas c ON c.cuenta_id = e.cuenta_id\n"
                    ")\n"
                    "SELECT cuenta_id, nombre_empresa, tipo_evento, fecha_evento\n"
                    "FROM eventos_rankeados\n"
                    "WHERE rn = 1\n"
                    "ORDER BY cuenta_id ASC;"
                ),
                explanation=(
                    "`ROW_NUMBER()` con desempate único por `evento_id DESC` garantiza exactamente una fila "
                    "por cuenta sin duplicados ante marcas de tiempo iguales."
                ),
                recommended_track_slug="advanced-queries",
                recommended_module_label="CTEs y Funciones de Ventana",
            ),
        ],
    ),
    InterviewTemplateDefinition(
        id="senior-engineering",
        title="SaaS Metrics & Churn Engineering (Senior)",
        seniority="Senior",
        description=(
            "Simulacro Senior: variación MoM de MRR con LAG(), retención de usuarios por cohorte y "
            "detección multi-señal de riesgo de churn evitando fan-out cartesiano."
        ),
        duration_minutes=45,
        skills=["CTE + LAG()", "Cohortes DATE_TRUNC", "COUNT(DISTINCT)", "Anti Fan-Out Multi-CTE"],
        challenges=[
            InterviewChallengeDefinition(
                id="int-sr-01",
                order=1,
                title="Evolución de MRR mensual y variación MoM (%)",
                skill_tag="CTE + LAG()",
                expected_columns=["periodo_mes", "mrr", "mrr_anterior", "variacion_mom_pct"],
                check_order=True,
                prompt=(
                    "Calcula el MRR mensual (`mrr`) sumando `monto` de facturas `'pagada'` por `periodo_mes`. "
                    "Usa `LAG()` para obtener `mrr_anterior` del mes previo y calcula `variacion_mom_pct` "
                    "redondeada a 2 decimales con `ROUND` (`NULL` en el primer mes). Ordena por `periodo_mes` ascendente."
                ),
                solution_query=(
                    "WITH mrr_mensual AS (\n"
                    "    SELECT periodo_mes, SUM(monto) AS mrr\n"
                    "    FROM facturas_saas\n"
                    "    WHERE estado_cobro = 'pagada'\n"
                    "    GROUP BY periodo_mes\n"
                    "),\n"
                    "con_anterior AS (\n"
                    "    SELECT\n"
                    "        periodo_mes,\n"
                    "        mrr,\n"
                    "        LAG(mrr) OVER (ORDER BY periodo_mes ASC) AS mrr_anterior\n"
                    "    FROM mrr_mensual\n"
                    ")\n"
                    "SELECT\n"
                    "    periodo_mes,\n"
                    "    mrr,\n"
                    "    mrr_anterior,\n"
                    "    ROUND(((mrr - mrr_anterior) * 100.0) / NULLIF(mrr_anterior, 0), 2) AS variacion_mom_pct\n"
                    "FROM con_anterior\n"
                    "ORDER BY periodo_mes ASC;"
                ),
                explanation=(
                    "Se agrega el MRR por mes en una CTE, se proyecta el mes previo con `LAG(mrr) OVER (ORDER BY periodo_mes)` "
                    "y se calcula el cambio porcentual protegido con `NULLIF(mrr_anterior, 0)`."
                ),
                recommended_track_slug="advanced-queries",
                recommended_module_label="Funciones de Ventana (LAG / LEAD)",
            ),
            InterviewChallengeDefinition(
                id="int-sr-02",
                order=2,
                title="Usuarios activos únicos por mes y cuenta",
                skill_tag="DATE_TRUNC + COUNT(DISTINCT)",
                expected_columns=["mes", "cuentas_activas", "usuarios_unicos", "total_eventos"],
                check_order=True,
                prompt=(
                    "Analiza la adopción mensual del producto en `eventos_uso`. Trunca `fecha_evento` a mes (`DATE_TRUNC('month', ...)::date`) "
                    "como `mes`, y calcula `cuentas_activas` (`COUNT(DISTINCT cuenta_id)`), `usuarios_unicos` "
                    "(`COUNT(DISTINCT usuario_email)`) y `total_eventos` (`COUNT(*)`). Ordena por `mes` ascendente."
                ),
                solution_query=(
                    "SELECT\n"
                    "    DATE_TRUNC('month', fecha_evento)::date AS mes,\n"
                    "    COUNT(DISTINCT cuenta_id) AS cuentas_activas,\n"
                    "    COUNT(DISTINCT usuario_email) AS usuarios_unicos,\n"
                    "    COUNT(*) AS total_eventos\n"
                    "FROM eventos_uso\n"
                    "GROUP BY DATE_TRUNC('month', fecha_evento)::date\n"
                    "ORDER BY mes ASC;"
                ),
                explanation=(
                    "`DATE_TRUNC('month', fecha_evento)::date` normaliza las marcas de tiempo al primer día del mes "
                    "para agrupar limpiamente y distinguir cuentas, usuarios únicos y volumen bruto de eventos."
                ),
                recommended_track_slug="sql-foundations",
                recommended_module_label="Agregación con COUNT(DISTINCT)",
            ),
            InterviewChallengeDefinition(
                id="int-sr-03",
                order=3,
                title="Detección de cuentas en riesgo de churn",
                skill_tag="Multi-CTE Anti Fan-Out",
                expected_columns=["cuenta_id", "nombre_empresa", "facturas_fallidas", "tickets_criticos_abiertos", "eventos_abril"],
                check_order=True,
                prompt=(
                    "Identifica cuentas con suscripción `'activa'` en riesgo de cancelación. Para evitar duplicación "
                    "cartesiana entre tablas de hechos, agrega por separado en CTEs: `facturas_fallidas` (cantidad de "
                    "facturas `'fallida'`), `tickets_criticos_abiertos` (tickets con `prioridad = 'critica'` y `estado != 'resuelto'`), "
                    "y `eventos_abril` (eventos en abril de 2025). Muestra `cuenta_id`, `nombre_empresa` y esas tres métricas "
                    "para cuentas activas que tengan al menos 1 factura fallida O al menos 1 ticket crítico abierto. "
                    "Ordena por `cuenta_id` ascendente."
                ),
                solution_query=(
                    "WITH fallos AS (\n"
                    "    SELECT s.cuenta_id, COUNT(*) AS facturas_fallidas\n"
                    "    FROM suscripciones s\n"
                    "    INNER JOIN facturas_saas f ON f.suscripcion_id = s.suscripcion_id\n"
                    "    WHERE f.estado_cobro = 'fallida'\n"
                    "    GROUP BY s.cuenta_id\n"
                    "),\n"
                    "criticos AS (\n"
                    "    SELECT cuenta_id, COUNT(*) AS tickets_criticos_abiertos\n"
                    "    FROM tickets_soporte\n"
                    "    WHERE prioridad = 'critica' AND estado <> 'resuelto'\n"
                    "    GROUP BY cuenta_id\n"
                    "),\n"
                    "uso_abril AS (\n"
                    "    SELECT cuenta_id, COUNT(*) AS eventos_abril\n"
                    "    FROM eventos_uso\n"
                    "    WHERE fecha_evento >= '2025-04-01' AND fecha_evento < '2025-05-01'\n"
                    "    GROUP BY cuenta_id\n"
                    ")\n"
                    "SELECT\n"
                    "    c.cuenta_id,\n"
                    "    c.nombre_empresa,\n"
                    "    COALESCE(fa.facturas_fallidas, 0) AS facturas_fallidas,\n"
                    "    COALESCE(cr.tickets_criticos_abiertos, 0) AS tickets_criticos_abiertos,\n"
                    "    COALESCE(ua.eventos_abril, 0) AS eventos_abril\n"
                    "FROM cuentas c\n"
                    "INNER JOIN suscripciones s ON s.cuenta_id = c.cuenta_id\n"
                    "LEFT JOIN fallos fa ON fa.cuenta_id = c.cuenta_id\n"
                    "LEFT JOIN criticos cr ON cr.cuenta_id = c.cuenta_id\n"
                    "LEFT JOIN uso_abril ua ON ua.cuenta_id = c.cuenta_id\n"
                    "WHERE s.estado = 'activa'\n"
                    "  AND (COALESCE(fa.facturas_fallidas, 0) >= 1 OR COALESCE(cr.tickets_criticos_abiertos, 0) >= 1)\n"
                    "ORDER BY c.cuenta_id ASC;"
                ),
                explanation=(
                    "Pre-agregar cada tabla de hechos en su propia CTE antes de hacer `LEFT JOIN` contra `cuentas` "
                    "evita el producto cartesiano (fan-out) que inflaría los conteos."
                ),
                recommended_track_slug="advanced-queries",
                recommended_module_label="CTEs y Consultas Multi-Etapa",
            ),
            InterviewChallengeDefinition(
                id="int-sr-04",
                order=4,
                title="Ingresos acumulados por mes y segmento",
                skill_tag="CTE + Running Total",
                expected_columns=["segmento", "periodo_mes", "mrr_mes", "ingreso_acumulado"],
                check_order=True,
                prompt=(
                    "Agrupa el ingreso `'pagada'` mensual (`mrr_mes`) por `segmento` y `periodo_mes`. "
                    "Después calcula `ingreso_acumulado` (suma acumulada cronológica particionada por `segmento`) "
                    "usando una función de ventana `SUM(...) OVER (...)`. Ordena por `segmento` ascendente y `periodo_mes` ascendente."
                ),
                solution_query=(
                    "WITH ingresos_seg AS (\n"
                    "    SELECT c.segmento, f.periodo_mes, SUM(f.monto) AS mrr_mes\n"
                    "    FROM cuentas c\n"
                    "    INNER JOIN suscripciones s ON s.cuenta_id = c.cuenta_id\n"
                    "    INNER JOIN facturas_saas f ON f.suscripcion_id = s.suscripcion_id\n"
                    "    WHERE f.estado_cobro = 'pagada'\n"
                    "    GROUP BY c.segmento, f.periodo_mes\n"
                    ")\n"
                    "SELECT\n"
                    "    segmento,\n"
                    "    periodo_mes,\n"
                    "    mrr_mes,\n"
                    "    SUM(mrr_mes) OVER (PARTITION BY segmento ORDER BY periodo_mes ASC) AS ingreso_acumulado\n"
                    "FROM ingresos_seg\n"
                    "ORDER BY segmento ASC, periodo_mes ASC;"
                ),
                explanation=(
                    "Separar la agregación mensual en una CTE antes del `SUM() OVER (PARTITION BY segmento ORDER BY periodo_mes)` "
                    "mantiene el cálculo acumulado limpio y sin mezclar granularidades."
                ),
                recommended_track_slug="advanced-queries",
                recommended_module_label="Funciones de Ventana Acumuladas",
            ),
            InterviewChallengeDefinition(
                id="int-sr-05",
                order=5,
                title="Participación porcentual de ingresos por industria",
                skill_tag="CTE + Window Total",
                expected_columns=["industria", "total_industria", "participacion_pct"],
                check_order=True,
                prompt=(
                    "Calcula el ingreso total `'pagada'` por `industria` (`total_industria`) y su participación "
                    "porcentual sobre el total global (`participacion_pct`), redondeada a 2 decimales con `ROUND`. "
                    "Ordena por `participacion_pct` descendente y desempata por `industria` ascendente."
                ),
                solution_query=(
                    "WITH por_industria AS (\n"
                    "    SELECT c.industria, SUM(f.monto) AS total_industria\n"
                    "    FROM cuentas c\n"
                    "    INNER JOIN suscripciones s ON s.cuenta_id = c.cuenta_id\n"
                    "    INNER JOIN facturas_saas f ON f.suscripcion_id = s.suscripcion_id\n"
                    "    WHERE f.estado_cobro = 'pagada'\n"
                    "    GROUP BY c.industria\n"
                    ")\n"
                    "SELECT\n"
                    "    industria,\n"
                    "    total_industria,\n"
                    "    ROUND(100.0 * total_industria / NULLIF(SUM(total_industria) OVER (), 0), 2) AS participacion_pct\n"
                    "FROM por_industria\n"
                    "ORDER BY participacion_pct DESC, industria ASC;"
                ),
                explanation=(
                    "`SUM(total_industria) OVER ()` obtiene el gran total sin colapsar las filas por industria, "
                    "y `NULLIF(..., 0)` previene división entre cero."
                ),
                recommended_track_slug="advanced-queries",
                recommended_module_label="CTEs y Funciones de Ventana",
            ),
            InterviewChallengeDefinition(
                id="int-sr-06",
                order=6,
                title="Retención de actividad entre enero y abril 2025",
                skill_tag="Multi-CTE Cohorte",
                expected_columns=["cuenta_id", "nombre_empresa", "eventos_enero", "eventos_abril", "estado_retencion"],
                check_order=True,
                prompt=(
                    "Toma como cohorte las cuentas que tuvieron al menos 1 evento en enero de 2025. "
                    "Muestra `cuenta_id`, `nombre_empresa`, `eventos_enero`, `eventos_abril` (0 si no tuvo en abril) "
                    "y `estado_retencion` (`'Retenida'` si `eventos_abril > 0`, `'Sin actividad'` en caso contrario). "
                    "Ordena por `cuenta_id` ascendente."
                ),
                solution_query=(
                    "WITH ene AS (\n"
                    "    SELECT cuenta_id, COUNT(*) AS eventos_enero\n"
                    "    FROM eventos_uso\n"
                    "    WHERE fecha_evento >= '2025-01-01' AND fecha_evento < '2025-02-01'\n"
                    "    GROUP BY cuenta_id\n"
                    "),\n"
                    "abr AS (\n"
                    "    SELECT cuenta_id, COUNT(*) AS eventos_abril\n"
                    "    FROM eventos_uso\n"
                    "    WHERE fecha_evento >= '2025-04-01' AND fecha_evento < '2025-05-01'\n"
                    "    GROUP BY cuenta_id\n"
                    ")\n"
                    "SELECT\n"
                    "    c.cuenta_id,\n"
                    "    c.nombre_empresa,\n"
                    "    e.eventos_enero,\n"
                    "    COALESCE(a.eventos_abril, 0) AS eventos_abril,\n"
                    "    CASE WHEN COALESCE(a.eventos_abril, 0) > 0 THEN 'Retenida' ELSE 'Sin actividad' END AS estado_retencion\n"
                    "FROM ene e\n"
                    "INNER JOIN cuentas c ON c.cuenta_id = e.cuenta_id\n"
                    "LEFT JOIN abr a ON a.cuenta_id = e.cuenta_id\n"
                    "ORDER BY c.cuenta_id ASC;"
                ),
                explanation=(
                    "Pre-agregar enero y abril en CTEs independientes evita fan-out y permite clasificar "
                    "con precisión qué cuentas de la cohorte inicial siguen activas."
                ),
                recommended_track_slug="advanced-queries",
                recommended_module_label="CTEs y Análisis de Cohortes",
            ),
        ],
    ),
]

TEMPLATES_BY_ID: Dict[str, InterviewTemplateDefinition] = {t.id: t for t in INTERVIEW_TEMPLATES}
CHALLENGES_BY_ID: Dict[str, InterviewChallengeDefinition] = {
    ch.id: ch for t in INTERVIEW_TEMPLATES for ch in t.challenges
}


def get_template_summaries() -> List[InterviewTemplateSummary]:
    return [
        InterviewTemplateSummary(
            id=t.id,
            title=t.title,
            seniority=t.seniority,
            description=t.description,
            duration_minutes=t.duration_minutes,
            duration_seconds=t.duration_minutes * 60,
            challenge_count=t.session_challenge_count,
            pool_size=len(t.challenges),
            skills=list(t.skills),
        )
        for t in INTERVIEW_TEMPLATES
    ]
