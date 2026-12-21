import pytest
from app.modules.runner.schemas import ColumnInfo, ExecutionResult, EvaluationStatus
from app.modules.runner.evaluator import evaluate_solution


def make_result(columns, rows, status="SUCCESS", error=None):
    col_infos = [ColumnInfo(name=c, type="varchar") for c in columns]
    return ExecutionResult(
        status=status,
        execution_time_ms=12.5,
        row_count=len(rows),
        columns=col_infos,
        rows=rows,
        error=error,
    )


def test_evaluator_exact_match():
    cols = ["nombre", "precio"]
    rows = [["Laptop Pro", 1200.0], ["Mouse", 25.0]]
    student = make_result(cols, rows)
    expected = make_result(cols, rows)

    res = evaluate_solution(student, expected, check_order=False, base_xp=40, hints_used=0)
    assert res.status == EvaluationStatus.PASSED
    assert res.xp_awarded == 40
    assert res.diff is None


def test_evaluator_unordered_match_passes_when_order_not_required():
    cols = ["nombre", "precio"]
    student_rows = [["Mouse", 25.0], ["Laptop Pro", 1200.0]]
    expected_rows = [["Laptop Pro", 1200.0], ["Mouse", 25.0]]
    student = make_result(cols, student_rows)
    expected = make_result(cols, expected_rows)

    res = evaluate_solution(student, expected, check_order=False, base_xp=50, hints_used=0)
    assert res.status == EvaluationStatus.PASSED
    assert res.xp_awarded == 50


def test_evaluator_unordered_match_fails_when_order_required():
    cols = ["nombre", "precio"]
    student_rows = [["Mouse", 25.0], ["Laptop Pro", 1200.0]]
    expected_rows = [["Laptop Pro", 1200.0], ["Mouse", 25.0]]
    student = make_result(cols, student_rows)
    expected = make_result(cols, expected_rows)

    res = evaluate_solution(student, expected, check_order=True, base_xp=50, hints_used=0)
    assert res.status == EvaluationStatus.FAILED
    assert res.xp_awarded == 0
    assert res.diff is not None
    assert "Discrepancia en la fila" in res.diff.reason


def test_evaluator_column_count_mismatch():
    student = make_result(["nombre"], [["Laptop Pro"], ["Mouse"]])
    expected = make_result(["nombre", "precio"], [["Laptop Pro", 1200.0], ["Mouse", 25.0]])

    res = evaluate_solution(student, expected, check_order=False, base_xp=50)
    assert res.status == EvaluationStatus.FAILED
    assert "Se esperaban 2 columnas" in res.diff.reason


def test_evaluator_column_name_mismatch():
    student = make_result(["name", "precio"], [["Laptop Pro", 1200.0]])
    expected = make_result(["nombre", "precio"], [["Laptop Pro", 1200.0]])

    res = evaluate_solution(student, expected, check_order=False, base_xp=50)
    assert res.status == EvaluationStatus.FAILED
    assert "Nombres de columnas devueltos no coinciden" in res.diff.reason


def test_evaluator_row_count_mismatch():
    cols = ["nombre", "precio"]
    student = make_result(cols, [["Laptop Pro", 1200.0]])
    expected = make_result(cols, [["Laptop Pro", 1200.0], ["Mouse", 25.0]])

    res = evaluate_solution(student, expected, check_order=False, base_xp=50)
    assert res.status == EvaluationStatus.FAILED
    assert "Tu consulta devolvió 1 filas, pero se esperaban 2" in res.diff.reason


def test_evaluator_hint_penalties():
    cols = ["nombre"]
    rows = [["Producto A"]]
    student = make_result(cols, rows)
    expected = make_result(cols, rows)

    # 1 pista: -15% -> 50 * 0.85 = 42
    res1 = evaluate_solution(student, expected, base_xp=50, hints_used=1)
    assert res1.xp_awarded == 42

    # 2 pistas: -30% -> 50 * 0.70 = 35
    res2 = evaluate_solution(student, expected, base_xp=50, hints_used=2)
    assert res2.xp_awarded == 35

    # 3 pistas: -45% -> 50 * 0.55 = 27
    res3 = evaluate_solution(student, expected, base_xp=50, hints_used=3)
    assert res3.xp_awarded == 27


def test_evaluator_xp_scales_without_artificial_minimum():
    """
    Verifica que el cálculo de XP respete proporcionalmente las recompensas base
    de 0, 5, 10, 20 y 100 XP eliminando cualquier mínimo artificial de 10 XP.
    """
    cols = ["val"]
    rows = [[1]]
    student = make_result(cols, rows)
    expected = make_result(cols, rows)

    # Base 0 XP
    for h in (0, 1, 2, 3):
        assert evaluate_solution(student, expected, base_xp=0, hints_used=h).xp_awarded == 0

    # Base 5 XP (Previamente colapsaba a 10 con GREATEST(10, ...))
    assert evaluate_solution(student, expected, base_xp=5, hints_used=0).xp_awarded == 5
    assert evaluate_solution(student, expected, base_xp=5, hints_used=1).xp_awarded == 4
    assert evaluate_solution(student, expected, base_xp=5, hints_used=2).xp_awarded == 3
    assert evaluate_solution(student, expected, base_xp=5, hints_used=3).xp_awarded == 2

    # Base 10 XP (Previamente con pistas seguía dando 10 por el mínimo artificial)
    assert evaluate_solution(student, expected, base_xp=10, hints_used=0).xp_awarded == 10
    assert evaluate_solution(student, expected, base_xp=10, hints_used=1).xp_awarded == 8
    assert evaluate_solution(student, expected, base_xp=10, hints_used=2).xp_awarded == 7
    assert evaluate_solution(student, expected, base_xp=10, hints_used=3).xp_awarded == 5

    # Base 20 XP
    assert evaluate_solution(student, expected, base_xp=20, hints_used=0).xp_awarded == 20
    assert evaluate_solution(student, expected, base_xp=20, hints_used=1).xp_awarded == 17
    assert evaluate_solution(student, expected, base_xp=20, hints_used=2).xp_awarded == 14
    assert evaluate_solution(student, expected, base_xp=20, hints_used=3).xp_awarded == 11

    # Base 100 XP
    assert evaluate_solution(student, expected, base_xp=100, hints_used=0).xp_awarded == 100
    assert evaluate_solution(student, expected, base_xp=100, hints_used=1).xp_awarded == 85
    assert evaluate_solution(student, expected, base_xp=100, hints_used=2).xp_awarded == 70
    assert evaluate_solution(student, expected, base_xp=100, hints_used=3).xp_awarded == 55


def test_evaluator_database_error():
    student = make_result([], [], status="ERROR", error="syntax error at or near 'FORM'")
    expected = make_result(["id"], [[1]])

    res = evaluate_solution(student, expected)
    assert res.status == EvaluationStatus.ERROR
    assert res.xp_awarded == 0
    assert "syntax error" in res.error


# ==============================================================================
# PRUEBAS DE PRECISIÓN DECIMAL Y REQUISITOS PEDAGÓGICOS (HALLAZGO SEC-07)
# ==============================================================================

def test_evaluator_decimal_exact_precision():
    """Demuestra que valores Decimal con alta precisión no sufren truncamiento por float."""
    from decimal import Decimal

    cols = ["id", "monto_preciso"]
    # Dos números que en float(IEEE 754) colapsarían por redondeo pero en Decimal son distintos
    val1 = Decimal("10000000000000.00000001")
    val2 = Decimal("10000000000000.00000002")

    student = make_result(cols, [[1, val1]])
    expected = make_result(cols, [[1, val2]])

    res = evaluate_solution(student, expected)
    assert res.status == EvaluationStatus.FAILED
    assert "no coinciden con el conjunto esperado" in res.diff.reason


def test_evaluator_decimal_scale_numerical_equivalence():
    """Valida que 1754.5 y 1754.50 sean numéricamente equivalentes en evaluación de valor."""
    from decimal import Decimal

    cols = ["id", "total"]
    student = make_result(cols, [[1, Decimal("1754.5")]])
    expected = make_result(cols, [[1, Decimal("1754.50")]])

    res = evaluate_solution(student, expected, enforce_scale=False)
    assert res.status == EvaluationStatus.PASSED


def test_evaluator_decimal_scale_strict_enforcement():
    """Demuestra que si enforce_scale=True, 1754.5 y 1754.50 son distinguidos por su escala."""
    from decimal import Decimal

    cols = ["id", "total"]
    student = make_result(cols, [[1, Decimal("1754.5")]])
    expected = make_result(cols, [[1, Decimal("1754.50")]])

    res = evaluate_solution(student, expected, enforce_scale=True)
    assert res.status == EvaluationStatus.FAILED


def test_evaluator_pedagogical_ast_check_fails_when_round_missing():
    """
    Demuestra la Capa 2: Si la consigna exige ROUND() y el estudiante multiplica directo
    sin usar ROUND (arrojando los mismos números), el evaluador rechaza con aviso didáctico.
    """
    cols = ["nombre_producto", "precio", "precio_con_iva"]
    rows = [["ProBook Ultra", 1450.0, 1754.5]]
    student_res = make_result(cols, rows)
    expected_res = make_result(cols, rows)

    expected_sql = "SELECT nombre_producto, precio, ROUND(precio * 1.21, 2) AS precio_con_iva FROM productos;"
    # Estudiante omitió ROUND()
    student_sql = "SELECT nombre_producto, precio, precio * 1.21 AS precio_con_iva FROM productos;"

    res = evaluate_solution(
        student_result=student_res,
        expected_result=expected_res,
        student_sql=student_sql,
        expected_sql=expected_sql,
    )
    assert res.status == EvaluationStatus.FAILED
    assert res.diff is not None
    assert "Requisito pedagógico no cumplido" in res.diff.reason
    assert "ROUND()" in res.diff.reason


def test_evaluator_pedagogical_ast_check_passes_when_round_present():
    """Si el estudiante sí incluye la función ROUND() requerida, la evaluación aprueba."""
    cols = ["nombre_producto", "precio", "precio_con_iva"]
    rows = [["ProBook Ultra", 1450.0, 1754.5]]
    student_res = make_result(cols, rows)
    expected_res = make_result(cols, rows)

    expected_sql = "SELECT nombre_producto, precio, ROUND(precio * 1.21, 2) AS precio_con_iva FROM productos;"
    student_sql = "SELECT nombre_producto, precio, ROUND(p.precio * 1.21, 2) AS precio_con_iva FROM productos p;"

    res = evaluate_solution(
        student_result=student_res,
        expected_result=expected_res,
        student_sql=student_sql,
        expected_sql=expected_sql,
    )
    assert res.status == EvaluationStatus.PASSED
    assert res.diff is None


def test_evaluator_pedagogical_ast_enforces_dml_and_ddl_root_and_returning():
    """
    Verifica que el inspector AST exija que la raíz de la consulta del estudiante coincida
    con la operación DML/DDL de expected_sql (INSERT, UPDATE, DELETE, CREATE, ALTER, DROP)
    y que exija RETURNING si la solución oficial lo utiliza.
    """
    cols = ["producto_id", "nombre_producto", "precio"]
    rows = [[16, "Webcam 4K", 120.0]]
    student_res = make_result(cols, rows)
    expected_res = make_result(cols, rows)

    expected_insert_returning = (
        "INSERT INTO productos (categoria_id, proveedor_id, nombre_producto, precio, stock) "
        "VALUES (3, 5, 'Webcam 4K', 120.00, 30) RETURNING producto_id, nombre_producto, precio;"
    )
    # 1. El alumno omitió RETURNING en un reto que exige RETURNING
    student_insert_no_returning = (
        "INSERT INTO productos (categoria_id, proveedor_id, nombre_producto, precio, stock) "
        "VALUES (3, 5, 'Webcam 4K', 120.00, 30);"
    )
    res_no_ret = evaluate_solution(
        student_result=student_res,
        expected_result=expected_res,
        student_sql=student_insert_no_returning,
        expected_sql=expected_insert_returning,
    )
    assert res_no_ret.status == EvaluationStatus.FAILED
    assert "RETURNING" in res_no_ret.diff.reason

    # 2. El alumno envió un UPDATE cuando la solución exige DELETE
    expected_delete = "DELETE FROM pagos WHERE estado_pago = 'rechazado';"
    student_wrong_dml = "UPDATE pagos SET estado_pago = 'aprobado' WHERE estado_pago = 'rechazado';"
    res_wrong_dml = evaluate_solution(
        student_result=student_res,
        expected_result=expected_res,
        student_sql=student_wrong_dml,
        expected_sql=expected_delete,
    )
    assert res_wrong_dml.status == EvaluationStatus.FAILED
    assert "DELETE" in res_wrong_dml.diff.reason

    # 3. En CREATE UNIQUE INDEX, el alumno olvidó la palabra clave UNIQUE
    expected_unique_idx = "CREATE UNIQUE INDEX idx_pedidos_cliente_fecha ON pedidos (cliente_id, fecha_pedido);"
    student_non_unique_idx = "CREATE INDEX idx_pedidos_cliente_fecha ON pedidos (cliente_id, fecha_pedido);"
    res_non_unique = evaluate_solution(
        student_result=student_res,
        expected_result=expected_res,
        student_sql=student_non_unique_idx,
        expected_sql=expected_unique_idx,
    )
    assert res_non_unique.status == EvaluationStatus.FAILED
    assert "UNIQUE" in res_non_unique.diff.reason


def test_evaluator_diagnostic_codes_and_hints():
    """Verifica diagnósticos pedagógicos deterministas para errores frecuentes de SQL."""
    # 1. Alias de columna distinto pero mismos datos
    student_alias = make_result(["nombre", "valor"], [["A", 10], ["B", 20]])
    expected_alias = make_result(["nombre_producto", "precio"], [["A", 10], ["B", 20]])
    res_alias = evaluate_solution(student_alias, expected_alias)
    assert res_alias.diff is not None
    assert res_alias.diff.diagnostic_code == "COLUMN_ALIAS_MISMATCH"
    assert "AS" in (res_alias.diff.diagnostic_hint or "")

    # 2. Filas duplicadas sobre el conjunto correcto
    student_dup = make_result(["ciudad"], [["Madrid"], ["Madrid"], ["CDMX"]])
    expected_dup = make_result(["ciudad"], [["Madrid"], ["CDMX"]])
    res_dup = evaluate_solution(student_dup, expected_dup)
    assert res_dup.diff is not None
    assert res_dup.diff.diagnostic_code == "DUPLICATE_ROWS"
    assert "DISTINCT" in (res_dup.diff.diagnostic_hint or "")

    # 3. Filas faltantes con valores NULL (INNER JOIN vs LEFT JOIN)
    student_inner = make_result(["cliente", "pedido_id"], [["Ana", 1]])
    expected_left = make_result(["cliente", "pedido_id"], [["Ana", 1], ["Luis", None]])
    res_left = evaluate_solution(student_inner, expected_left)
    assert res_left.diff is not None
    assert res_left.diff.diagnostic_code == "MISSING_NULL_JOIN_ROWS"
    assert "LEFT JOIN" in (res_left.diff.diagnostic_hint or "")

    # 4. Orden incorrecto con mismos datos
    student_order = make_result(["id"], [[2], [1]])
    expected_order = make_result(["id"], [[1], [2]])
    res_order = evaluate_solution(student_order, expected_order, check_order=True)
    assert res_order.diff is not None
    assert res_order.diff.diagnostic_code == "WRONG_ROW_ORDER"
    assert "ORDER BY" in (res_order.diff.diagnostic_hint or "")

    # 5. Filas faltantes / sobrantes genéricas
    res_missing = evaluate_solution(
        make_result(["id"], [[1]]),
        make_result(["id"], [[1], [2], [3]]),
    )
    assert res_missing.diff is not None
    assert res_missing.diff.diagnostic_code == "MISSING_ROWS"
    assert "2 filas" in (res_missing.diff.diagnostic_hint or "")

    res_extra = evaluate_solution(
        make_result(["id"], [[1], [2], [3]]),
        make_result(["id"], [[1], [2]]),
    )
    assert res_extra.diff is not None
    assert res_extra.diff.diagnostic_code == "EXTRA_ROWS"
    assert "1 filas" in (res_extra.diff.diagnostic_hint or "")


def test_evaluator_pedagogical_ast_insert_select_and_drop_if_exists():
    """Verifica que Capa 2 exija INSERT ... SELECT y DROP ... IF EXISTS cuando la solución oficial los usa."""
    res_data = make_result(["id", "val"], [[1, 10]])

    # INSERT ... SELECT rechazado si el alumno usa VALUES
    expected_insert_select = (
        "INSERT INTO inventario (almacen_id, producto_id, cantidad_disponible) "
        "SELECT 3, producto_id, 12 FROM productos WHERE categoria_id = 5 AND producto_id <> 15;"
    )
    student_values = (
        "INSERT INTO inventario (almacen_id, producto_id, cantidad_disponible) "
        "VALUES (3, 13, 12), (3, 14, 12);"
    )
    res_ins = evaluate_solution(
        res_data,
        res_data,
        student_sql=student_values,
        expected_sql=expected_insert_select,
    )
    assert res_ins.status == EvaluationStatus.FAILED
    assert "INSERT INTO ... SELECT" in (res_ins.diff.reason if res_ins.diff else "")

    res_ins_ok = evaluate_solution(
        res_data,
        res_data,
        student_sql=expected_insert_select,
        expected_sql=expected_insert_select,
    )
    assert res_ins_ok.status == EvaluationStatus.PASSED

    # DROP TABLE IF EXISTS rechazado si omite IF EXISTS
    expected_drop_tbl = "DROP TABLE IF EXISTS auditoria_obsoleta CASCADE;"
    student_drop_tbl = "DROP TABLE auditoria_obsoleta CASCADE;"
    res_dt = evaluate_solution(
        res_data,
        res_data,
        student_sql=student_drop_tbl,
        expected_sql=expected_drop_tbl,
    )
    assert res_dt.status == EvaluationStatus.FAILED
    assert "IF EXISTS" in (res_dt.diff.reason if res_dt.diff else "")

    # DROP INDEX IF EXISTS rechazado si omite IF EXISTS
    expected_drop_idx = "DROP INDEX IF EXISTS idx_clientes_pais_antiguo;"
    student_drop_idx = "DROP INDEX idx_clientes_pais_antiguo;"
    res_di = evaluate_solution(
        res_data,
        res_data,
        student_sql=student_drop_idx,
        expected_sql=expected_drop_idx,
    )
    assert res_di.status == EvaluationStatus.FAILED
    assert "IF EXISTS" in (res_di.diff.reason if res_di.diff else "")



