import asyncio
from collections import deque
from datetime import datetime, timezone
from enum import Enum
import logging
import re
import threading
from typing import Deque, Dict, List, Tuple, Union

import httpx
import sqlglot
from sqlglot import exp
from sqlglot.errors import ParseError
from app.core.config import settings
from app.modules.runner.schemas import ExecutionMode

logger = logging.getLogger(__name__)

# Buffer circular de alta velocidad en memoria para trazabilidad forense de bloqueos AST
_SECURITY_AUDIT_LOCK = threading.Lock()
_SECURITY_AUDIT_BUFFER: Deque[Dict[str, str]] = deque(maxlen=500)


async def _persist_security_violation_to_supabase(event: Dict[str, str]) -> None:
    """Persiste de forma asíncrona una violación AST en Supabase sin bloquear la respuesta."""
    if not settings.SUPABASE_SERVICE_ROLE_KEY or not settings.SUPABASE_URL:
        return
    url = f"{settings.SUPABASE_URL.rstrip('/')}/rest/v1/security_audit_logs"
    headers = {
        "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
        "Content-Type": "application/json",
        "Prefer": "return=minimal",
    }
    payload = {
        "created_at": event["timestamp"],
        "client_ip": event["client_ip"],
        "user_id": event["user_id"],
        "rule_violated": event["rule_violated"],
        "submitted_sql_snippet": event["submitted_sql_snippet"],
        "blocked_node": event["blocked_node"],
    }
    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            resp = await client.post(url, json=payload, headers=headers)
            if resp.status_code not in (200, 201, 204):
                logger.warning(
                    f"No se pudo persistir violación de seguridad en Supabase ({resp.status_code}): {resp.text[:160]}"
                )
    except Exception as exc:
        logger.warning(f"Error de red al persistir violación de seguridad en Supabase: {exc}")


def record_security_violation(
    rule_violated: str,
    submitted_sql: str,
    blocked_node: str,
    client_ip: str = "unknown",
    user_id: str = "guest",
) -> None:
    """Registra una violación detectada por el analizador AST en memoria y en Supabase (si aplica)."""
    snippet = " ".join((submitted_sql or "").strip().split())[:240]
    event = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "client_ip": client_ip or "unknown",
        "user_id": user_id or "guest",
        "rule_violated": rule_violated,
        "submitted_sql_snippet": snippet,
        "blocked_node": blocked_node,
    }
    with _SECURITY_AUDIT_LOCK:
        _SECURITY_AUDIT_BUFFER.appendleft(event)

    if settings.SUPABASE_SERVICE_ROLE_KEY and settings.SUPABASE_URL:
        try:
            loop = asyncio.get_running_loop()
            loop.create_task(_persist_security_violation_to_supabase(event))
        except RuntimeError:
            pass


def get_security_audit_logs(limit: int = 100) -> List[Dict[str, str]]:
    """Devuelve las últimas violaciones de seguridad AST en orden cronológico inverso."""
    bounded = max(1, min(limit, 500))
    with _SECURITY_AUDIT_LOCK:
        return list(_SECURITY_AUDIT_BUFFER)[:bounded]


def clear_security_audit_logs() -> None:
    """Limpia el buffer circular de auditoría (útil para aislamiento en pruebas)."""
    with _SECURITY_AUDIT_LOCK:
        _SECURITY_AUDIT_BUFFER.clear()

# Tipos de nodos del AST que representan operaciones de mutación, DDL o control transaccional
MUTATION_NODES = (
    exp.Insert,
    exp.Update,
    exp.Delete,
    exp.Drop,
    exp.Alter,
    exp.Create,
    exp.Command,
    exp.Grant,
    exp.Revoke,
    exp.TruncateTable,
    exp.Transaction,
    exp.Merge,
    exp.Copy,
)

# Nodos prohibidos siempre en CUALQUIER modo (RCE, escalada de privilegios, manipulación de sesión/archivos)
ALWAYS_FORBIDDEN_NODES = (
    exp.Command,
    exp.Grant,
    exp.Revoke,
    exp.TruncateTable,
    exp.Transaction,
    exp.Merge,
    exp.Copy,
)

# Raíces válidas permitidas según el modo de ejecución del ejercicio
ALLOWED_ROOTS = (
    exp.Query,
    exp.Subquery,
)

DML_ALLOWED_ROOTS = (
    exp.Insert,
    exp.Update,
    exp.Delete,
)

DDL_ALLOWED_ROOTS = (
    exp.Create,
    exp.Alter,
    exp.Drop,
)

ALLOWED_DDL_KINDS = {"TABLE", "INDEX", "VIEW"}

# Límite máximo de cardinalidad permitida para literales numéricos en generate_series()
MAX_GENERATE_SERIES_SPAN = 10_000

# Prefijos de funciones del sistema bloqueados para evitar bypasses por variantes (ej. pg_sleep_for, lo_from_bytea)
DANGEROUS_FUNCTION_PREFIXES = (
    "pg_sleep",
    "lo_",
    "pg_advisory",
    "dblink",
    "query_to_",
    "table_to_",
    "schema_to_",
    "database_to_",
    "pg_read_",
    "pg_write_",
    "pg_stat_get_",
)

# Esquemas internos de PostgreSQL bloqueados explícitamente
BLOCKED_SYSTEM_SCHEMAS = frozenset({
    "pg_catalog",
    "information_schema",
})

# Funciones del sistema con potencial de DoS, acceso al sistema de archivos, escape de red o reconocimiento
DANGEROUS_FUNCTIONS = {
    "pg_sleep",
    "pg_sleep_for",
    "pg_sleep_until",
    "pg_terminate_backend",
    "pg_cancel_backend",
    "pg_read_file",
    "pg_read_binary_file",
    "pg_write_file",
    "pg_write_binary_file",
    "dblink",
    "dblink_exec",
    "dblink_connect",
    "pg_ls_dir",
    "pg_stat_file",
    "lo_export",
    "lo_import",
    "lo_creat",
    "lo_create",
    "lo_open",
    "lo_read",
    "lo_write",
    "lo_unlink",
    "lo_from_bytea",
    "lo_get",
    "lo_put",
    "set_config",
    "current_setting",
    "query_to_xml",
    "query_to_xml_and_xmlschema",
    "query_to_json",
    "table_to_xml",
    "table_to_xml_and_xmlschema",
    "xpath",
    "xpath_exists",
    "xmlparse",
    "pg_advisory_lock",
    "pg_advisory_xact_lock",
    "pg_advisory_xact_lock_shared",
    "pg_try_advisory_lock",
    "pg_try_advisory_lock_shared",
    "pg_try_advisory_xact_lock",
    "pg_try_advisory_xact_lock_shared",
    "pg_advisory_lock_shared",
    "pg_advisory_unlock_all",
    "pg_reload_conf",
    "pg_rotate_logfile",
    "pg_switch_wal",
    "pg_create_restore_point",
    "pg_export_snapshot",
    "pg_stat_get_activity",
    "inet_server_addr",
    "inet_server_port",
    "inet_client_addr",
    "inet_client_port",
    "pg_backend_pid",
    "pg_relation_filepath",
    "pg_get_functiondef",
    "pg_get_viewdef",
    "txid_current",
    "pg_current_xact_id",
    "pg_current_logfile",
    "version",
    "currentversion",
    "current_database",
    "currentdatabase",
    "current_user",
    "currentuser",
    "session_user",
    "sessionuser",
}

# Tablas y catálogos internos sensibles con información de seguridad o credenciales
SENSITIVE_TABLES = {
    "pg_shadow",
    "pg_authid",
    "pg_user",
    "pg_roles",
    "pg_stat_activity",
    "pg_settings",
    "pg_config",
    "pg_file_settings",
    "pg_hba_file_rules",
    "pg_ident_file_mappings",
    "pg_shmem_allocations",
    "pg_stat_ssl",
    "pg_stat_gssapi",
}

# Nombres legibles de palabras clave para mensajes de error
KEYWORD_NAMES = {
    exp.Drop: "DROP",
    exp.Alter: "ALTER",
    exp.Insert: "INSERT",
    exp.Update: "UPDATE",
    exp.Delete: "DELETE",
    exp.Create: "CREATE",
    exp.Grant: "GRANT",
    exp.Revoke: "REVOKE",
    exp.TruncateTable: "TRUNCATE",
    exp.Copy: "COPY",
    exp.Transaction: "TRANSACTION",
}


def strip_sql_comments(sql: str) -> str:
    """
    Elimina comentarios SQL (-- ... y /* ... */ anidados) preservando intactos
    los literales de cadena ('...', E'...', dollar-quoted $$...$$ / $tag$...$tag$)
    y los identificadores entre comillas dobles ("...").
    """
    result: List[str] = []
    i = 0
    n = len(sql)
    in_single_quote = False
    in_escape_quote = False
    in_double_quote = False
    dollar_tag: Union[str, None] = None

    while i < n:
        ch = sql[i]
        nxt = sql[i + 1] if i + 1 < n else ""

        # Dentro de literal dollar-quoted ($tag$...$tag$)
        if dollar_tag is not None:
            if sql.startswith(dollar_tag, i):
                result.append(dollar_tag)
                i += len(dollar_tag)
                dollar_tag = None
                continue
            result.append(ch)
            i += 1
            continue

        # Dentro de cadena C-style escape (E'...')
        if in_escape_quote:
            result.append(ch)
            if ch == "\\" and i + 1 < n:
                result.append(nxt)
                i += 2
                continue
            if ch == "'":
                if nxt == "'":
                    result.append(nxt)
                    i += 2
                    continue
                in_escape_quote = False
            i += 1
            continue

        # Dentro de literal simple ('...')
        if in_single_quote:
            result.append(ch)
            if ch == "'":
                if nxt == "'":
                    result.append(nxt)
                    i += 2
                    continue
                in_single_quote = False
            i += 1
            continue

        # Dentro de identificador comillas dobles ("...")
        if in_double_quote:
            result.append(ch)
            if ch == '"':
                if nxt == '"':
                    result.append(nxt)
                    i += 2
                    continue
                in_double_quote = False
            i += 1
            continue

        # Inicio de cadena escape E'...' / e'...'
        if ch in ("E", "e") and nxt == "'":
            prev = sql[i - 1] if i > 0 else " "
            if not (prev.isalnum() or prev == "_"):
                in_escape_quote = True
                result.append(ch)
                result.append(nxt)
                i += 2
                continue

        if ch == "'":
            in_single_quote = True
            result.append(ch)
            i += 1
            continue

        if ch == '"':
            in_double_quote = True
            result.append(ch)
            i += 1
            continue

        # Inicio de literal dollar-quoted ($$ o $tag$)
        if ch == "$":
            tag_match = re.match(r"\$([A-Za-z_][A-Za-z0-9_]*)?\$", sql[i:])
            if tag_match:
                dollar_tag = tag_match.group(0)
                result.append(dollar_tag)
                i += len(dollar_tag)
                continue

        # Comentario de línea (-- ...)
        if ch == "-" and nxt == "-":
            i += 2
            while i < n and sql[i] != "\n":
                i += 1
            continue

        # Comentario de bloque con soporte de anidamiento (/* /* ... */ */)
        if ch == "/" and nxt == "*":
            depth = 1
            i += 2
            while i < n and depth > 0:
                if i + 1 < n and sql[i] == "/" and sql[i + 1] == "*":
                    depth += 1
                    i += 2
                    continue
                if i + 1 < n and sql[i] == "*" and sql[i + 1] == "/":
                    depth -= 1
                    i += 2
                    continue
                i += 1
            result.append(" ")
            continue

        result.append(ch)
        i += 1

    return "".join(result).strip()


def _extract_numeric_literal(node: exp.Expression) -> Union[int, None]:
    """Extrae un entero si el nodo AST es un literal numérico (incluyendo negativos)."""
    if isinstance(node, exp.Literal) and node.is_number:
        try:
            return int(str(node.this))
        except (ValueError, TypeError):
            return None
    if isinstance(node, exp.Neg) and isinstance(node.this, exp.Literal) and node.this.is_number:
        try:
            return -int(str(node.this.this))
        except (ValueError, TypeError):
            return None
    return None


def validate_sql_security(
    sql: str,
    client_ip: str = "unknown",
    user_id: str = "guest",
    mode: Union[ExecutionMode, str] = ExecutionMode.READ_ONLY,
    target_schema: str = "public",
) -> Tuple[bool, str]:
    """
    Valida que la consulta SQL enviada sea segura y apta para ejecución en el sandbox
    mediante análisis sintáctico de AST con SQLGlot (dialecto PostgreSQL).
    
    Aplica defensa en profundidad según el modo de ejecución (`read_only`, `dml`, `ddl`):
    1. Comprobación de consulta no vacía y longitud máxima (MAX_SQL_LENGTH).
    2. Parseo sintáctico fail-closed y control de sentencias múltiples.
    3. Allowlist contextual de nodos raíz según `mode`.
    4. Denylist profunda en todo el árbol AST.
    5. Restricción de funciones peligrosas del sistema y cardinalidad literal en generate_series().
    6. Aislamiento por esquema (public vs interview_saas) y bloqueo de catálogos internos.
    
    Retorna (is_valid, error_message).
    """
    exec_mode = ExecutionMode(mode) if isinstance(mode, str) else mode

    if not sql or not sql.strip():
        return False, "La consulta SQL no puede estar vacía."

    if len(sql) > settings.MAX_SQL_LENGTH:
        record_security_violation(
            rule_violated="SQL_LENGTH_LIMIT_EXCEEDED",
            submitted_sql=sql[:500],
            blocked_node=f"len={len(sql)}",
            client_ip=client_ip,
            user_id=user_id,
        )
        return (
            False,
            f"La consulta SQL excede el tamaño máximo permitido ({settings.MAX_SQL_LENGTH:,} caracteres).",
        )

    clean_raw = strip_sql_comments(sql).strip()
    if not clean_raw:
        return False, "La consulta SQL no puede estar vacía."

    # 1. Parseo de la consulta con SQLGlot dialecto PostgreSQL
    try:
        statements = [s for s in sqlglot.parse(sql, read="postgres") if s is not None]
    except ParseError as e:
        logger.warning(f"Error de parseo AST en consulta: {e}")
        record_security_violation(
            rule_violated="AST_PARSE_ERROR",
            submitted_sql=sql,
            blocked_node="ParseError",
            client_ip=client_ip,
            user_id=user_id,
        )
        return False, f"Error de base de datos (SyntaxError): {str(e)}"
    except Exception as e:
        logger.warning(f"Error inesperado al parsear AST: {e}")
        record_security_violation(
            rule_violated="AST_PARSE_UNEXPECTED",
            submitted_sql=sql,
            blocked_node=type(e).__name__,
            client_ip=client_ip,
            user_id=user_id,
        )
        return False, f"Error de base de datos (ParseError): {str(e)}"

    if not statements:
        return False, "La consulta SQL no contiene ninguna instrucción ejecutable."

    # 2. Control de sentencias múltiples (previene inyección de queries encadenadas)
    if len(statements) > 1:
        record_security_violation(
            rule_violated="MULTI_STATEMENT_BLOCKED",
            submitted_sql=sql,
            blocked_node=f"Statements[{len(statements)}]",
            client_ip=client_ip,
            user_id=user_id,
        )
        return False, "No está permitido ejecutar múltiples consultas en una sola transacción."

    root = statements[0]

    # 3. Allowlist contextual de nodos raíz permitidos
    if exec_mode == ExecutionMode.READ_ONLY:
        allowed_roots = ALLOWED_ROOTS
        mode_hint = "Solo se permiten consultas de lectura (SELECT o CTEs con WITH)."
    elif exec_mode == ExecutionMode.DML:
        allowed_roots = DML_ALLOWED_ROOTS
        mode_hint = "Este reto requiere una instrucción de manipulación de datos (INSERT, UPDATE o DELETE)."
    else:
        allowed_roots = DDL_ALLOWED_ROOTS
        mode_hint = "Este reto requiere una instrucción de definición de esquema o índices (CREATE, ALTER o DROP)."

    if not isinstance(root, allowed_roots):
        blocked_name = type(root).__name__
        for node_type, name in KEYWORD_NAMES.items():
            if isinstance(root, node_type):
                blocked_name = name
                record_security_violation(
                    rule_violated="DISALLOWED_ROOT_STATEMENT",
                    submitted_sql=sql,
                    blocked_node=blocked_name,
                    client_ip=client_ip,
                    user_id=user_id,
                )
                return False, f"La instrucción '{name}' no está permitida en este entorno de práctica."
        record_security_violation(
            rule_violated="DISALLOWED_ROOT_STATEMENT",
            submitted_sql=sql,
            blocked_node=blocked_name,
            client_ip=client_ip,
            user_id=user_id,
        )
        return False, mode_hint

    # En modo DDL, validar que el tipo de objeto sea explícitamente TABLE, INDEX o VIEW (fail-closed)
    if exec_mode == ExecutionMode.DDL:
        ddl_kind = str(root.args.get("kind") or "").upper()
        if ddl_kind not in ALLOWED_DDL_KINDS:
            record_security_violation(
                rule_violated="DISALLOWED_DDL_OBJECT_KIND",
                submitted_sql=sql,
                blocked_node=ddl_kind or type(root).__name__,
                client_ip=client_ip,
                user_id=user_id,
            )
            return False, f"No está permitido definir o modificar objetos de tipo '{ddl_kind or 'sistema'}' en el sandbox."

    # 4. Denylist profunda: inspección de TODO el árbol AST
    for node in root.walk():
        if isinstance(node, ALWAYS_FORBIDDEN_NODES):
            keyword = KEYWORD_NAMES.get(type(node), type(node).__name__.upper())
            record_security_violation(
                rule_violated="ALWAYS_FORBIDDEN_NODE_BLOCKED",
                submitted_sql=sql,
                blocked_node=keyword,
                client_ip=client_ip,
                user_id=user_id,
            )
            return False, f"La instrucción '{keyword}' no está permitida en este entorno de práctica."

        if exec_mode == ExecutionMode.READ_ONLY and isinstance(node, MUTATION_NODES):
            keyword = "operación no permitida"
            for node_type, name in KEYWORD_NAMES.items():
                if isinstance(node, node_type):
                    keyword = name
                    break
            else:
                keyword = node.key.upper() if getattr(node, "key", None) else type(node).__name__.upper()
            record_security_violation(
                rule_violated="NESTED_MUTATION_OR_DDL_BLOCKED",
                submitted_sql=sql,
                blocked_node=keyword,
                client_ip=client_ip,
                user_id=user_id,
            )
            return False, f"La instrucción '{keyword}' no está permitida en este entorno de práctica."

        if exec_mode == ExecutionMode.DML and isinstance(node, DDL_ALLOWED_ROOTS):
            keyword = KEYWORD_NAMES.get(type(node), type(node).__name__.upper())
            record_security_violation(
                rule_violated="DDL_IN_DML_MODE_BLOCKED",
                submitted_sql=sql,
                blocked_node=keyword,
                client_ip=client_ip,
                user_id=user_id,
            )
            return False, f"La instrucción '{keyword}' no está permitida en un ejercicio de manipulación DML."

        if exec_mode == ExecutionMode.DDL and isinstance(node, DML_ALLOWED_ROOTS):
            keyword = KEYWORD_NAMES.get(type(node), type(node).__name__.upper())
            record_security_violation(
                rule_violated="DML_IN_DDL_MODE_BLOCKED",
                submitted_sql=sql,
                blocked_node=keyword,
                client_ip=client_ip,
                user_id=user_id,
            )
            return False, f"La instrucción '{keyword}' no está permitida en un ejercicio de definición DDL."

    # 5. Detección de funciones peligrosas del sistema y acotamiento estricto de generate_series()
    generate_series_product = 1
    generate_series_types = (exp.GenerateSeries, getattr(exp, "ExplodingGenerateSeries", exp.GenerateSeries))
    for func in root.find_all(exp.Func):
        if isinstance(func, exp.Anonymous):
            func_name = (func.name or "").lower()
        else:
            func_name = (func.key or "").lower()

        if func_name in DANGEROUS_FUNCTIONS or func_name.startswith(DANGEROUS_FUNCTION_PREFIXES):
            record_security_violation(
                rule_violated="DANGEROUS_SYSTEM_FUNCTION",
                submitted_sql=sql,
                blocked_node=func_name,
                client_ip=client_ip,
                user_id=user_id,
            )
            return False, f"El uso de la función '{func_name}' está estrictamente restringido."

        if isinstance(func, generate_series_types) or func_name == "generate_series":
            start_arg = func.args.get("start") if isinstance(func, generate_series_types) else None
            end_arg = func.args.get("end") if isinstance(func, generate_series_types) else None
            if start_arg is None and end_arg is None and isinstance(func, exp.Anonymous):
                exprs = func.expressions or []
                if len(exprs) >= 2:
                    start_arg, end_arg = exprs[0], exprs[1]
            start_val = _extract_numeric_literal(start_arg) if start_arg is not None else None
            end_val = _extract_numeric_literal(end_arg) if end_arg is not None else None
            if start_val is None or end_val is None:
                record_security_violation(
                    rule_violated="GENERATE_SERIES_NON_LITERAL",
                    submitted_sql=sql,
                    blocked_node="generate_series(non-literal)",
                    client_ip=client_ip,
                    user_id=user_id,
                )
                return (
                    False,
                    "Solo se permiten límites enteros literales en generate_series().",
                )
            span = abs(end_val - start_val)
            if span > MAX_GENERATE_SERIES_SPAN:
                record_security_violation(
                    rule_violated="GENERATE_SERIES_LIMIT_EXCEEDED",
                    submitted_sql=sql,
                    blocked_node=f"generate_series({start_val}, {end_val})",
                    client_ip=client_ip,
                    user_id=user_id,
                )
                return (
                    False,
                    f"El rango solicitado en generate_series excede el límite permitido ({MAX_GENERATE_SERIES_SPAN:,} elementos).",
                )
            generate_series_product *= (span + 1)
            if generate_series_product > MAX_GENERATE_SERIES_SPAN:
                record_security_violation(
                    rule_violated="GENERATE_SERIES_CARTESIAN_LIMIT_EXCEEDED",
                    submitted_sql=sql,
                    blocked_node=f"generate_series_product={generate_series_product}",
                    client_ip=client_ip,
                    user_id=user_id,
                )
                return (
                    False,
                    f"El producto cartesiano de generate_series excede el límite permitido ({MAX_GENERATE_SERIES_SPAN:,} filas).",
                )

    # 6. Detección de acceso a catálogos internos y aislamiento entre esquemas (public vs interview_saas)
    normalized_target_schema = (target_schema or "public").lower()
    for table in root.find_all(exp.Table):
        t_name = (table.name or "").lower()
        t_schema = (table.db or "").lower()
        if t_schema in BLOCKED_SYSTEM_SCHEMAS:
            record_security_violation(
                rule_violated="BLOCKED_SYSTEM_SCHEMA_ACCESS",
                submitted_sql=sql,
                blocked_node=f"{t_schema}.{t_name}",
                client_ip=client_ip,
                user_id=user_id,
            )
            return False, f"El acceso al esquema interno '{t_schema}' no está permitido."
        if t_name in SENSITIVE_TABLES:
            record_security_violation(
                rule_violated="SENSITIVE_SYSTEM_TABLE_ACCESS",
                submitted_sql=sql,
                blocked_node=t_name,
                client_ip=client_ip,
                user_id=user_id,
            )
            return False, f"El acceso a la tabla interna del sistema '{t_name}' no está permitido."
        if normalized_target_schema == "public" and t_schema == "interview_saas":
            record_security_violation(
                rule_violated="CROSS_SCHEMA_ACCESS_BLOCKED",
                submitted_sql=sql,
                blocked_node=f"{t_schema}.{t_name}",
                client_ip=client_ip,
                user_id=user_id,
            )
            return False, "No está permitido acceder al esquema 'interview_saas' desde este contexto."
        if normalized_target_schema == "interview_saas" and t_schema == "public":
            record_security_violation(
                rule_violated="CROSS_SCHEMA_ACCESS_BLOCKED",
                submitted_sql=sql,
                blocked_node=f"{t_schema}.{t_name}",
                client_ip=client_ip,
                user_id=user_id,
            )
            return False, "No está permitido acceder al esquema 'public' desde una sesión de entrevista."

    return True, ""


def enforce_row_limit(sql: str, max_rows: int = 1000) -> str:
    """
    Asegura mediante manipulación del AST que la consulta de lectura tenga una cláusula LIMIT
    que no supere max_rows. Si la raíz es una sentencia DML o DDL, la devuelve intacta.
    """
    try:
        tree = sqlglot.parse_one(sql, read="postgres")
        if not isinstance(tree, ALLOWED_ROOTS):
            return sql.strip()
        limit_node = tree.args.get("limit")
        if limit_node and limit_node.expression:
            try:
                current_limit = int(limit_node.expression.this)
                if current_limit > max_rows:
                    tree.set("limit", exp.Limit(expression=exp.Literal.number(max_rows)))
            except (ValueError, TypeError, AttributeError):
                tree.set("limit", exp.Limit(expression=exp.Literal.number(max_rows)))
        else:
            tree = tree.limit(max_rows)
        return tree.sql(dialect="postgres")
    except Exception:
        clean = strip_sql_comments(sql).rstrip(";").strip()
        if not re.match(r"^\s*(SELECT|WITH|\()", clean, re.IGNORECASE):
            return sql.strip()
        limit_match = re.search(r"\bLIMIT\s+(\d+)\b", clean, re.IGNORECASE)
        if limit_match:
            current_limit = int(limit_match.group(1))
            if current_limit > max_rows:
                return re.sub(r"\bLIMIT\s+\d+\b", f"LIMIT {max_rows}", clean, flags=re.IGNORECASE)
            return clean
        return f"{clean} LIMIT {max_rows}"
