from typing import List
import sqlglot
from sqlglot import exp


def analyze_sql_quality(sql: str, passed: bool = False) -> List[str]:
    """
    Analiza el AST de una consulta SQL en PostgreSQL para generar notas de calidad
    en el reporte post-mortem de entrevistas técnicas (sin llamadas externas).
    """
    cleaned = (sql or "").strip()
    if not cleaned:
        return []

    try:
        tree = sqlglot.parse_one(cleaned, read="postgres")
    except Exception:
        return []

    notes: List[str] = []

    # 1. Evitar SELECT * (ignorar COUNT(*))
    has_select_star = any(
        isinstance(node, exp.Star) and not isinstance(node.parent, exp.Count)
        for node in tree.walk()
    )
    if has_select_star:
        notes.append(
            "Evita SELECT * en entrevistas: proyecta explícitamente las columnas requeridas."
        )

    # 2. Advertencia sobre NOT IN (SELECT ...)
    has_not_in_subquery = False
    for node in tree.walk():
        if isinstance(node, exp.Not) and isinstance(node.this, exp.In):
            in_node = node.this
            if in_node.args.get("query") is not None or any(
                isinstance(e, (exp.Subquery, exp.Select)) for e in (in_node.expressions or [])
            ):
                has_not_in_subquery = True
                break
        elif isinstance(node, exp.In) and node.args.get("query") is not None:
            if isinstance(node.parent, exp.Not):
                has_not_in_subquery = True
                break
    if has_not_in_subquery:
        notes.append(
            "Precaución con NOT IN sobre subconsultas: si existe algún NULL puede devolver 0 filas; prefiere NOT EXISTS o LEFT JOIN ... IS NULL."
        )

    # 3. Combinación redundante de SELECT DISTINCT + GROUP BY
    for sel in tree.find_all(exp.Select):
        if sel.args.get("distinct") is not None and sel.args.get("group") is not None:
            notes.append(
                "Combinar SELECT DISTINCT con GROUP BY suele ser redundante; revisa la granularidad del agrupamiento."
            )
            break

    if passed and not notes:
        notes.append(
            "Consulta limpia: proyección explícita y sin anti-patrones detectados."
        )

    return notes
