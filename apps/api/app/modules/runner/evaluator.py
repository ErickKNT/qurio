from collections import Counter
from decimal import Decimal, InvalidOperation
from typing import Any, List, Optional, Tuple
import sqlglot
from sqlglot import exp

from app.modules.runner.schemas import (
    DiffResult,
    EvaluationResponse,
    EvaluationStatus,
    ExecutionResult,
)


def normalize_cell(val: Any, enforce_scale: bool = False) -> Any:
    """
    Normaliza un valor para comparación preservando la precisión Decimal exacta
    y evitando pérdidas de precisión inherentes al estándar IEEE 754 (float).
    
    - Si enforce_scale=False: compara equivalencia numérica pura (1754.5 == 1754.50).
    - Si enforce_scale=True: preserva escala exacta (1754.50 != 1754.5).
    """
    if val is None:
        return None
    if isinstance(val, (int, float, Decimal)):
        try:
            d = Decimal(str(val))
            if not enforce_scale:
                # Normaliza para que 1754.5 y 1754.50 tengan la misma tupla interna
                # pero sin truncar decimales significativos
                return d.normalize()
            return (d, d.as_tuple().exponent)
        except InvalidOperation:
            return val
    if isinstance(val, str):
        return val.strip()
    return val


def row_to_comparable_tuple(row: List[Any], enforce_scale: bool = False) -> Tuple[Any, ...]:
    """Convierte una fila en una tupla normalizada y comparable con exactitud Decimal."""
    return tuple(normalize_cell(cell, enforce_scale=enforce_scale) for cell in row)


def inspect_pedagogical_requirements(
    student_sql: str, expected_sql: str
) -> Tuple[bool, Optional[str]]:
    """
    Capa 2 de Evaluación: Inspección del AST para verificar el cumplimiento
    de requisitos didácticos esenciales (ej. uso explícito de ROUND, comando DML/DDL, RETURNING, UNIQUE)
    incluso si los datos numéricos o la consulta de verificación coinciden.
    """
    try:
        expected_ast = sqlglot.parse_one(expected_sql, read="postgres")
        student_ast = sqlglot.parse_one(student_sql, read="postgres")
    except Exception:
        # Si no es parseable en este punto, el SQL runner ya lo habrá filtrado
        return True, None

    # 0. Comprobación de tipo de sentencia raíz para retos DML y DDL
    dml_ddl_root_types = (
        (exp.Insert, "INSERT"),
        (exp.Update, "UPDATE"),
        (exp.Delete, "DELETE"),
        (exp.Create, "CREATE"),
        (exp.Alter, "ALTER"),
        (exp.Drop, "DROP"),
    )
    for node_cls, label in dml_ddl_root_types:
        if isinstance(expected_ast, node_cls) and not isinstance(student_ast, node_cls):
            return (
                False,
                f"Requisito pedagógico no cumplido: La consigna requiere utilizar una instrucción {label}.",
            )

    # 0b. Comprobación de INSERT INTO ... SELECT cuando la solución oficial lo exige
    if isinstance(expected_ast, exp.Insert) and expected_ast.find(exp.Select) is not None:
        if student_ast.find(exp.Select) is None:
            return (
                False,
                "Requisito pedagógico no cumplido: La consigna requiere poblar los datos con INSERT INTO ... SELECT en lugar de valores fijos con VALUES.",
            )

    # 0c. Comprobación de DROP ... IF EXISTS cuando la solución oficial lo exige
    if isinstance(expected_ast, exp.Drop) and bool(expected_ast.args.get("exists")):
        if not bool(student_ast.args.get("exists")):
            return (
                False,
                "Requisito pedagógico no cumplido: La consigna requiere incluir la cláusula IF EXISTS para evitar errores si el objeto no existe.",
            )

    # 1. Comprobación de cláusula RETURNING cuando la solución oficial la exige
    expected_has_returning = expected_ast.find(exp.Returning) is not None
    if expected_has_returning and student_ast.find(exp.Returning) is None:
        return (
            False,
            "Requisito pedagógico no cumplido: La consigna requiere utilizar la cláusula RETURNING "
            "para proyectar inmediatamente las columnas de los registros afectados.",
        )

    # 2. Comprobación de CREATE UNIQUE INDEX cuando la solución oficial lo exige
    if isinstance(expected_ast, exp.Create) and str(expected_ast.args.get("kind") or "").upper() == "INDEX":
        expected_unique = bool(expected_ast.args.get("unique"))
        student_unique = bool(student_ast.args.get("unique"))
        if expected_unique and not student_unique:
            return (
                False,
                "Requisito pedagógico no cumplido: La consigna requiere definir un índice único (CREATE UNIQUE INDEX).",
            )

    # 3. Comprobación de ROUND: Si la solución de referencia exige ROUND
    expected_has_round = any(
        isinstance(n, exp.Round)
        or (isinstance(n, exp.Anonymous) and (n.name or "").lower() == "round")
        for n in expected_ast.walk()
    )
    if expected_has_round:
        student_has_round = any(
            isinstance(n, exp.Round)
            or (isinstance(n, exp.Anonymous) and (n.name or "").lower() == "round")
            for n in student_ast.walk()
        )
        if not student_has_round:
            return (
                False,
                "Requisito pedagógico no cumplido: La consigna requiere utilizar la función ROUND() "
                "para asegurar el redondeo explícito de los valores calculados.",
            )

    return True, None


def _diagnose_semantic_mismatch(
    student_result: ExecutionResult,
    expected_result: ExecutionResult,
    check_order: bool,
    enforce_scale: bool,
    mismatch_stage: str,
) -> Tuple[Optional[str], Optional[str]]:
    """
    Genera un diagnóstico pedagógico determinista a partir del resultado del estudiante
    y el resultado esperado (sin llamadas externas a LLM).
    """
    norm_student = [
        row_to_comparable_tuple(r, enforce_scale=enforce_scale)
        for r in student_result.rows
    ]
    norm_expected = [
        row_to_comparable_tuple(r, enforce_scale=enforce_scale)
        for r in expected_result.rows
    ]

    if mismatch_stage == "column_names":
        expected_cols = [c.name for c in expected_result.columns]
        data_matches = (
            norm_student == norm_expected
            if check_order
            else Counter(norm_student) == Counter(norm_expected)
        )
        if data_matches:
            return (
                "COLUMN_ALIAS_MISMATCH",
                f"Los datos coinciden, pero los nombres de columna no. Usa alias AS para proyectar exactamente: {', '.join(expected_cols)}.",
            )
        return (
            "COLUMN_NAME_MISMATCH",
            "Revisa el orden y los alias AS de las columnas solicitadas en la consigna.",
        )

    if mismatch_stage == "row_count":
        student_set = set(norm_student)
        expected_set = set(norm_expected)
        if student_result.row_count > expected_result.row_count and student_set == expected_set:
            return (
                "DUPLICATE_ROWS",
                "Tu consulta devuelve filas duplicadas sobre el conjunto correcto. Revisa si necesitas SELECT DISTINCT o ajustar la condición ON de tu JOIN.",
            )
        if student_result.row_count < expected_result.row_count:
            missing_rows = expected_set - student_set
            if any(None in row for row in missing_rows):
                return (
                    "MISSING_NULL_JOIN_ROWS",
                    "Faltan registros con valores NULL (sin coincidencia en la tabla relacionada). Revisa si usaste INNER JOIN en lugar de LEFT JOIN.",
                )
            missing = expected_result.row_count - student_result.row_count
            return (
                "MISSING_ROWS",
                f"Faltan {missing} filas respecto al resultado esperado. Revisa tus filtros WHERE, HAVING o cláusula LIMIT.",
            )
        extra = student_result.row_count - expected_result.row_count
        return (
            "EXTRA_ROWS",
            f"Sobran {extra} filas que no cumplen las condiciones del reto. Revisa tus filtros WHERE / HAVING o condiciones de unión.",
        )

    if mismatch_stage == "order":
        return (
            "WRONG_ROW_ORDER",
            "Las filas y valores coinciden exactamente con la solución, pero el orden es distinto. Revisa tu cláusula ORDER BY (columna y dirección ASC/DESC).",
        )

    if mismatch_stage == "content":
        return (
            "VALUE_MISMATCH",
            "La cantidad de filas coincide, pero algunos valores difieren. Verifica cálculos, filtros condicionales o condiciones de agregación.",
        )

    return None, None


def evaluate_solution(
    student_result: ExecutionResult,
    expected_result: ExecutionResult,
    check_order: bool = False,
    base_xp: int = 45,
    hints_used: int = 0,
    student_sql: Optional[str] = None,
    expected_sql: Optional[str] = None,
    enforce_scale: bool = False,
) -> EvaluationResponse:
    """
    Evalúa semánticamente el resultado del estudiante comparándolo contra el esperado.
    Implementa arquitectura de dos capas:
    - Capa 1: Equivalencia de datos con precisión Decimal estricta.
    - Capa 2: Inspector pedagógico de AST para validar funciones requeridas por la consigna.
    """
    # 1. Si la consulta del estudiante arrojó un error de sintaxis o motor
    if student_result.status == "ERROR":
        return EvaluationResponse(
            status=EvaluationStatus.ERROR,
            execution_time_ms=student_result.execution_time_ms,
            xp_awarded=0,
            error=student_result.error,
            message="La consulta no pudo ejecutarse debido a un error de base de datos.",
        )

    # Nombres de columnas esperadas y devueltas (en minúsculas para tolerancia de alias)
    expected_col_names = [c.name.lower() for c in expected_result.columns]
    student_col_names = [c.name.lower() for c in student_result.columns]

    # 2. Validación de cantidad de columnas
    if len(student_col_names) != len(expected_col_names):
        return EvaluationResponse(
            status=EvaluationStatus.FAILED,
            execution_time_ms=student_result.execution_time_ms,
            xp_awarded=0,
            columns=[c.name for c in student_result.columns],
            rows=student_result.rows,
            diff=DiffResult(
                reason=f"Se esperaban {len(expected_col_names)} columnas, pero tu consulta devolvió {len(student_col_names)}.",
                expected_columns=[c.name for c in expected_result.columns],
                actual_columns=[c.name for c in student_result.columns],
                expected_row_count=expected_result.row_count,
                actual_row_count=student_result.row_count,
                sample_expected_rows=expected_result.rows[:5],
                sample_actual_rows=student_result.rows[:5],
            ),
            message="El número de columnas proyectadas no coincide con el requerimiento del ejercicio.",
        )

    # 3. Validación de nombres de columnas
    if student_col_names != expected_col_names:
        diag_code, diag_hint = _diagnose_semantic_mismatch(
            student_result, expected_result, check_order, enforce_scale, "column_names"
        )
        return EvaluationResponse(
            status=EvaluationStatus.FAILED,
            execution_time_ms=student_result.execution_time_ms,
            xp_awarded=0,
            columns=[c.name for c in student_result.columns],
            rows=student_result.rows,
            diff=DiffResult(
                reason=f"Nombres de columnas devueltos no coinciden. Esperados: {expected_col_names}, Recibidos: {student_col_names}",
                expected_columns=[c.name for c in expected_result.columns],
                actual_columns=[c.name for c in student_result.columns],
                expected_row_count=expected_result.row_count,
                actual_row_count=student_result.row_count,
                sample_expected_rows=expected_result.rows[:5],
                sample_actual_rows=student_result.rows[:5],
                diagnostic_code=diag_code,
                diagnostic_hint=diag_hint,
            ),
            message="Verifica los nombres o alias de las columnas solicitadas en la consigna.",
        )

    # 4. Validación de cantidad de registros devueltos
    if student_result.row_count != expected_result.row_count:
        diag_code, diag_hint = _diagnose_semantic_mismatch(
            student_result, expected_result, check_order, enforce_scale, "row_count"
        )
        return EvaluationResponse(
            status=EvaluationStatus.FAILED,
            execution_time_ms=student_result.execution_time_ms,
            xp_awarded=0,
            columns=[c.name for c in student_result.columns],
            rows=student_result.rows,
            diff=DiffResult(
                reason=f"Tu consulta devolvió {student_result.row_count} filas, pero se esperaban {expected_result.row_count}.",
                expected_columns=[c.name for c in expected_result.columns],
                actual_columns=[c.name for c in student_result.columns],
                expected_row_count=expected_result.row_count,
                actual_row_count=student_result.row_count,
                sample_expected_rows=expected_result.rows[:5],
                sample_actual_rows=student_result.rows[:5],
                diagnostic_code=diag_code,
                diagnostic_hint=diag_hint,
            ),
            message="El conjunto de datos devuelto tiene una cantidad de filas diferente a la esperada. Revisa los filtros WHERE o las condiciones de unión JOIN.",
        )

    # 5. Capa 1: Validación de contenido fila por fila con precisión Decimal
    norm_student_rows = [
        row_to_comparable_tuple(r, enforce_scale=enforce_scale)
        for r in student_result.rows
    ]
    norm_expected_rows = [
        row_to_comparable_tuple(r, enforce_scale=enforce_scale)
        for r in expected_result.rows
    ]

    if check_order:
        for idx, (s_row, e_row) in enumerate(zip(norm_student_rows, norm_expected_rows)):
            if s_row != e_row:
                stage = "order" if Counter(norm_student_rows) == Counter(norm_expected_rows) else "content"
                diag_code, diag_hint = _diagnose_semantic_mismatch(
                    student_result, expected_result, check_order, enforce_scale, stage
                )
                return EvaluationResponse(
                    status=EvaluationStatus.FAILED,
                    execution_time_ms=student_result.execution_time_ms,
                    xp_awarded=0,
                    columns=[c.name for c in student_result.columns],
                    rows=student_result.rows,
                    diff=DiffResult(
                        reason=f"Discrepancia en la fila {idx + 1}. Esperado: {list(e_row)}, Obtenido: {list(s_row)}",
                        expected_columns=[c.name for c in expected_result.columns],
                        actual_columns=[c.name for c in student_result.columns],
                        expected_row_count=expected_result.row_count,
                        actual_row_count=student_result.row_count,
                        sample_expected_rows=expected_result.rows[:5],
                        sample_actual_rows=student_result.rows[:5],
                        diagnostic_code=diag_code,
                        diagnostic_hint=diag_hint,
                    ),
                    message="El orden o los valores de los registros no coinciden con la solución esperada. Verifica tu cláusula ORDER BY.",
                )
    else:
        student_counter = Counter(norm_student_rows)
        expected_counter = Counter(norm_expected_rows)

        if student_counter != expected_counter:
            diag_code, diag_hint = _diagnose_semantic_mismatch(
                student_result, expected_result, check_order, enforce_scale, "content"
            )
            return EvaluationResponse(
                status=EvaluationStatus.FAILED,
                execution_time_ms=student_result.execution_time_ms,
                xp_awarded=0,
                columns=[c.name for c in student_result.columns],
                rows=student_result.rows,
                diff=DiffResult(
                    reason="Los registros devueltos no coinciden con el conjunto esperado de datos.",
                    expected_columns=[c.name for c in expected_result.columns],
                    actual_columns=[c.name for c in student_result.columns],
                    expected_row_count=expected_result.row_count,
                    actual_row_count=student_result.row_count,
                    sample_expected_rows=expected_result.rows[:5],
                    sample_actual_rows=student_result.rows[:5],
                    diagnostic_code=diag_code,
                    diagnostic_hint=diag_hint,
                ),
                message="Algunos registros devueltos no corresponden con el resultado correcto. Revisa tus filtros condicionales.",
            )

    # 6. Capa 2: Inspección de Requisitos Pedagógicos en AST
    if student_sql and expected_sql:
        is_pedagogically_valid, reason = inspect_pedagogical_requirements(
            student_sql=student_sql, expected_sql=expected_sql
        )
        if not is_pedagogically_valid:
            return EvaluationResponse(
                status=EvaluationStatus.FAILED,
                execution_time_ms=student_result.execution_time_ms,
                xp_awarded=0,
                columns=[c.name for c in student_result.columns],
                rows=student_result.rows,
                diff=DiffResult(
                    reason=reason,
                    expected_columns=[c.name for c in expected_result.columns],
                    actual_columns=[c.name for c in student_result.columns],
                    expected_row_count=expected_result.row_count,
                    actual_row_count=student_result.row_count,
                    sample_expected_rows=expected_result.rows[:5],
                    sample_actual_rows=student_result.rows[:5],
                ),
                message=reason,
            )

    # 7. Cálculo de XP con penalización por pistas
    penalty_rate = min(0.45, hints_used * 0.15)
    calculated_xp = min(base_xp, max(0, int(base_xp * (1.0 - penalty_rate))))

    return EvaluationResponse(
        status=EvaluationStatus.PASSED,
        execution_time_ms=student_result.execution_time_ms,
        xp_awarded=calculated_xp,
        columns=[c.name for c in student_result.columns],
        rows=student_result.rows,
        message="Consulta correcta. El resultado coincide con la salida esperada.",
    )
