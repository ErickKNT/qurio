from datetime import datetime, timedelta, timezone
import pytest
from fastapi.testclient import TestClient

from app.core.auth import AuthenticatedUser, get_required_current_user
from app.main import app
from app.modules.interviews.catalog import CHALLENGES_BY_ID, INTERVIEW_TEMPLATES
from app.modules.interviews.service import _LOCAL_SESSIONS, reset_local_interview_store
from app.modules.runner.security import ExecutionMode, validate_sql_security
from app.modules.runner.service import sandbox_runner


@pytest.fixture(autouse=True)
def _clean_store():
    reset_local_interview_store()
    yield
    reset_local_interview_store()


@pytest.fixture
def auth_client():
    fake_user = AuthenticatedUser(id="00000000-0000-0000-0000-000000000123", email="candidato@qurio.dev")
    app.dependency_overrides[get_required_current_user] = lambda: fake_user
    client = TestClient(app)
    yield client
    app.dependency_overrides.clear()


def test_interviews_require_auth():
    client = TestClient(app)
    resp = client.get("/api/v1/interviews/templates")
    assert resp.status_code == 401


def test_all_18_interview_solutions_pass_read_only_security():
    assert len(INTERVIEW_TEMPLATES) == 3
    assert len(CHALLENGES_BY_ID) == 18
    for tpl in INTERVIEW_TEMPLATES:
        assert len(tpl.challenges) == 6
    for cid, ch in CHALLENGES_BY_ID.items():
        is_safe, err = validate_sql_security(ch.solution_query, mode=ExecutionMode.READ_ONLY)
        assert is_safe is True, f"{cid} falló seguridad AST: {err}"


@pytest.mark.asyncio
async def test_interview_saas_isolation_and_18_solutions_in_sandbox():
    """Verifica aislamiento contra public.* y que las 18 soluciones devuelven filas en interview_saas."""
    try:
        await sandbox_runner.initialize()
    except Exception as exc:
        import os
        if os.getenv("CI", "").lower() == "true":
            pytest.fail(f"Sandbox PostgreSQL requerido en CI no está disponible: {exc}")
        pytest.skip(f"Sandbox PostgreSQL no disponible en localhost:5433 ({exc})")

    # Aislamiento: 'clientes' pertenece a public.*, no debe verse desde interview_saas
    leak_res = await sandbox_runner.execute_query(
        "SELECT * FROM clientes;",
        mode=ExecutionMode.READ_ONLY,
        target_schema="interview_saas",
    )
    assert leak_res.status == "ERROR"

    # Las 9 soluciones oficiales deben ejecutarse limpiamente y devolver entre 1 y 50 filas
    for cid, ch in CHALLENGES_BY_ID.items():
        res = await sandbox_runner.execute_query(
            ch.solution_query,
            mode=ExecutionMode.READ_ONLY,
            target_schema="interview_saas",
        )
        assert res.status == "SUCCESS", f"{cid} falló en sandbox: {res.error}"
        assert 1 <= res.row_count <= 50, f"{cid} devolvió {res.row_count} filas"


def test_full_interview_lifecycle_auto_close_and_expiration(auth_client: TestClient, monkeypatch):
    """Valida inicio, reanudación, ocultamiento de soluciones, conteo de fallos, auto-cierre y expiración."""
    from app.modules.runner.schemas import ColumnInfo, EvaluationResponse, EvaluationStatus, ExecutionResult
    import app.modules.interviews.service as svc

    async def fake_execute(sql: str, **kwargs):
        if "WRONG" in sql.upper():
            return ExecutionResult(
                status="SUCCESS",
                execution_time_ms=4.0,
                row_count=1,
                columns=[ColumnInfo(name="cuenta_id", type="int4")],
                rows=[[999]],
            )
        return ExecutionResult(
            status="SUCCESS",
            execution_time_ms=5.0,
            row_count=1,
            columns=[ColumnInfo(name="cuenta_id", type="int4")],
            rows=[[2]],
        )

    def fake_evaluate(**kwargs):
        rows = kwargs["student_result"].rows
        if rows == [[999]]:
            return EvaluationResponse(
                status=EvaluationStatus.FAILED,
                execution_time_ms=4.0,
                xp_awarded=0,
                message="Discrepancia en filas.",
            )
        return EvaluationResponse(
            status=EvaluationStatus.PASSED,
            execution_time_ms=5.0,
            xp_awarded=0,
            message="Correcto.",
        )

    monkeypatch.setattr(svc.sandbox_runner, "execute_query", fake_execute)
    monkeypatch.setattr(svc, "evaluate_solution", fake_evaluate)

    # 1. Templates
    tpl_resp = auth_client.get("/api/v1/interviews/templates")
    assert tpl_resp.status_code == 200
    assert len(tpl_resp.json()) == 3

    # 2. Start + resume
    s1 = auth_client.post("/api/v1/interviews/sessions", json={"template_id": "junior-sql"})
    assert s1.status_code == 200
    s1_data = s1.json()
    sid = s1_data["id"]
    assigned_ids = [ch["id"] for ch in s1_data["challenges"]]
    assert len(assigned_ids) == 3
    first_cid = assigned_ids[0]
    assert s1_data["status"] == "in_progress"
    assert all(ch["reference_solution"] is None for ch in s1_data["challenges"])

    s2 = auth_client.post("/api/v1/interviews/sessions", json={"template_id": "mid-analytics"})
    assert s2.status_code == 200
    assert s2.json()["id"] == sid  # Reanuda la sesión activa única

    # 3. Run libre
    run_resp = auth_client.post(
        f"/api/v1/interviews/sessions/{sid}/run",
        json={"challenge_id": first_cid, "sql": "SELECT 1;"},
    )
    assert run_resp.status_code == 200
    assert run_resp.json()["execution"]["status"] == "SUCCESS"

    # 4. Submit fallido incrementa failed_attempts y mantiene oculta la solución
    fail_resp = auth_client.post(
        f"/api/v1/interviews/sessions/{sid}/submit",
        json={"challenge_id": first_cid, "sql": "SELECT WRONG;"},
    )
    assert fail_resp.status_code == 200
    assert fail_resp.json()["challenge_passed"] is False
    assert fail_resp.json()["failed_attempts"] == 1
    assert fail_resp.json()["session_completed"] is False

    # 5. Aprobar los 3 retos asignados a la sesión dispara auto-cierre y revela soluciones + feedback + calidad AST
    for cid in assigned_ids:
        ok_resp = auth_client.post(
            f"/api/v1/interviews/sessions/{sid}/submit",
            json={"challenge_id": cid, "sql": "SELECT 2;"},
        )
        assert ok_resp.status_code == 200

    final_data = ok_resp.json()
    assert final_data["session_completed"] is True
    assert final_data["session"]["status"] == "completed"
    assert final_data["session"]["score"] == 100
    assert final_data["session"]["time_feedback"] is not None
    assert all(ch["reference_solution"] is not None for ch in final_data["session"]["challenges"])
    assert all(ch["recommended_track_slug"] for ch in final_data["session"]["challenges"])
    assert all(len(ch["quality_notes"]) >= 1 for ch in final_data["session"]["challenges"])

    # 6. Segunda sesión de junior-sql rota hacia los 3 retos no vistos (0 repeticiones inmediatas)
    exp_resp = auth_client.post("/api/v1/interviews/sessions", json={"template_id": "junior-sql"})
    exp_data = exp_resp.json()
    exp_sid = exp_data["id"]
    second_ids = [ch["id"] for ch in exp_data["challenges"]]
    assert len(second_ids) == 3
    assert set(assigned_ids).isdisjoint(set(second_ids)), (
        f"La rotación repitió retos inmediatos: {assigned_ids} vs {second_ids}"
    )

    # 7. Expiración en servidor bloquea con 409
    _LOCAL_SESSIONS[exp_sid]["expires_at"] = (datetime.now(timezone.utc) - timedelta(seconds=10)).isoformat()

    blocked = auth_client.post(
        f"/api/v1/interviews/sessions/{exp_sid}/submit",
        json={"challenge_id": second_ids[0], "sql": "SELECT 2;"},
    )
    assert blocked.status_code == 409
    detail_after = auth_client.get(f"/api/v1/interviews/sessions/{exp_sid}")
    assert detail_after.json()["status"] == "expired"
    assert all(ch["reference_solution"] is not None for ch in detail_after.json()["challenges"])


def test_analyze_sql_quality_rubric():
    from app.modules.interviews.quality import analyze_sql_quality

    star_notes = analyze_sql_quality("SELECT * FROM cuentas;", passed=True)
    assert any("SELECT *" in n for n in star_notes)

    not_in_notes = analyze_sql_quality(
        "SELECT cuenta_id FROM cuentas WHERE cuenta_id NOT IN (SELECT cuenta_id FROM eventos_uso);",
        passed=True,
    )
    assert any("NOT IN" in n for n in not_in_notes)

    distinct_group_notes = analyze_sql_quality(
        "SELECT DISTINCT pais FROM cuentas GROUP BY pais;", passed=True
    )
    assert any("DISTINCT" in n and "GROUP BY" in n for n in distinct_group_notes)

    clean_notes = analyze_sql_quality(
        "SELECT cuenta_id, COUNT(*) AS total FROM cuentas GROUP BY cuenta_id;", passed=True
    )
    assert len(clean_notes) == 1
    assert "limpia" in clean_notes[0].lower()


def test_sec06_interview_run_and_submit_enforce_maintenance_and_rate_limit(monkeypatch):
    """SEC-06: /run y /submit aplican killswitch de mantenimiento (503) y rate limit (429)."""
    from app.core.config import settings
    from app.core.rate_limit import rate_limiter
    from app.core.system_state import system_state

    app.dependency_overrides[get_required_current_user] = lambda: AuthenticatedUser(
        id="00000000-0000-0000-0000-000000009999",
        email="interview-guard@qurio.dev",
        role="authenticated",
        is_guest=False,
    )
    rate_limiter._history.clear()
    try:
        client = TestClient(app)

        # 1. Maintenance mode killswitch -> 503
        system_state.set_maintenance_mode(True)
        r_run_503 = client.post(
            "/api/v1/interviews/sessions/nonexistent/run",
            json={"challenge_id": "jr-1", "sql": "SELECT 1;"},
        )
        r_sub_503 = client.post(
            "/api/v1/interviews/sessions/nonexistent/submit",
            json={"challenge_id": "jr-1", "sql": "SELECT 1;"},
        )
        assert r_run_503.status_code == 503
        assert r_sub_503.status_code == 503

        # 2. Rate limit -> 429
        system_state.set_maintenance_mode(False)
        monkeypatch.setattr(settings, "RATE_LIMIT_AUTH_PER_MINUTE", 1)
        r_first = client.post(
            "/api/v1/interviews/sessions/nonexistent/run",
            json={"challenge_id": "jr-1", "sql": "SELECT 1;"},
        )
        assert r_first.status_code == 404  # pasó guards, sesión no existe
        r_second = client.post(
            "/api/v1/interviews/sessions/nonexistent/submit",
            json={"challenge_id": "jr-1", "sql": "SELECT 1;"},
        )
        assert r_second.status_code == 429
        assert "retry-after" in r_second.headers
    finally:
        system_state.set_maintenance_mode(False)
        rate_limiter._history.clear()
        app.dependency_overrides.clear()

