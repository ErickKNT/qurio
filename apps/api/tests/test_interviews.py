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
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()


def test_interviews_require_auth():
    with TestClient(app) as client:
        resp = client.get("/api/v1/interviews/templates")
        assert resp.status_code == 401


def test_all_9_interview_solutions_pass_read_only_security():
    assert len(INTERVIEW_TEMPLATES) == 3
    assert len(CHALLENGES_BY_ID) == 9
    for cid, ch in CHALLENGES_BY_ID.items():
        is_safe, err = validate_sql_security(ch.solution_query, mode=ExecutionMode.READ_ONLY)
        assert is_safe is True, f"{cid} falló seguridad AST: {err}"


@pytest.mark.asyncio
async def test_interview_saas_isolation_and_9_solutions_in_sandbox():
    """Verifica aislamiento contra public.* y que las 9 soluciones devuelven filas en interview_saas."""
    try:
        await sandbox_runner.initialize()
    except Exception as exc:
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
    sid = s1.json()["id"]
    assert s1.json()["status"] == "in_progress"
    assert all(ch["reference_solution"] is None for ch in s1.json()["challenges"])

    s2 = auth_client.post("/api/v1/interviews/sessions", json={"template_id": "mid-analytics"})
    assert s2.status_code == 200
    assert s2.json()["id"] == sid  # Reanuda la sesión activa única

    # 3. Run libre
    run_resp = auth_client.post(
        f"/api/v1/interviews/sessions/{sid}/run",
        json={"challenge_id": "int-jr-01", "sql": "SELECT 1;"},
    )
    assert run_resp.status_code == 200
    assert run_resp.json()["execution"]["status"] == "SUCCESS"

    # 4. Submit fallido incrementa failed_attempts y mantiene oculta la solución
    fail_resp = auth_client.post(
        f"/api/v1/interviews/sessions/{sid}/submit",
        json={"challenge_id": "int-jr-01", "sql": "SELECT WRONG;"},
    )
    assert fail_resp.status_code == 200
    assert fail_resp.json()["challenge_passed"] is False
    assert fail_resp.json()["failed_attempts"] == 1
    assert fail_resp.json()["session_completed"] is False

    # 5. Aprobar los 3 retos dispara auto-cierre y revela soluciones + feedback
    for cid in ("int-jr-01", "int-jr-02", "int-jr-03"):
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

    # 6. Expiración en servidor bloquea con 409
    exp_resp = auth_client.post("/api/v1/interviews/sessions", json={"template_id": "junior-sql"})
    exp_sid = exp_resp.json()["id"]
    _LOCAL_SESSIONS[exp_sid]["expires_at"] = (datetime.now(timezone.utc) - timedelta(seconds=10)).isoformat()

    blocked = auth_client.post(
        f"/api/v1/interviews/sessions/{exp_sid}/submit",
        json={"challenge_id": "int-jr-01", "sql": "SELECT 2;"},
    )
    assert blocked.status_code == 409
    detail_after = auth_client.get(f"/api/v1/interviews/sessions/{exp_sid}")
    assert detail_after.json()["status"] == "expired"
    assert all(ch["reference_solution"] is not None for ch in detail_after.json()["challenges"])
