from unittest.mock import patch
from fastapi.testclient import TestClient

from app.core.auth import AuthenticatedUser, get_optional_current_user, get_required_current_user
from app.main import app
from app.modules.certificates.service import _LOCAL_CERT_BY_CODE, _LOCAL_CERT_BY_KEY


def _student_user() -> AuthenticatedUser:
    return AuthenticatedUser(
        id="00000000-0000-0000-0000-000000001111",
        email="student@qurio.dev",
        role="authenticated",
        is_guest=False,
        app_metadata={},
    )


def _admin_user() -> AuthenticatedUser:
    return AuthenticatedUser(
        id="00000000-0000-0000-0000-00000000a001",
        email="erickbonillamx@gmail.com",
        role="authenticated",
        is_guest=False,
        app_metadata={"role": "admin"},
    )


def test_student_cannot_issue_qa_or_incomplete_certificate():
    _LOCAL_CERT_BY_KEY.clear()
    _LOCAL_CERT_BY_CODE.clear()
    app.dependency_overrides[get_required_current_user] = _student_user

    try:
        client = TestClient(app)
        res_qa = client.post(
            "/api/v1/certificates/issue",
            json={
                "track_id": "sql-foundations",
                "track_title": "1. Fundamentos de SQL",
                "total_exercises": 24,
                "qa_preview": True,
            },
        )
        assert res_qa.status_code == 403

        with patch("app.modules.certificates.service._get_user_passed_exercise_ids", return_value=set()):
            res_incomplete = client.post(
                "/api/v1/certificates/issue",
                json={
                    "track_id": "sql-foundations",
                    "track_title": "1. Fundamentos de SQL",
                    "total_exercises": 24,
                    "qa_preview": False,
                },
            )
            assert res_incomplete.status_code == 403
    finally:
        app.dependency_overrides.clear()


def test_admin_can_issue_verify_and_download_pdf_and_linkedin_certificate():
    _LOCAL_CERT_BY_KEY.clear()
    _LOCAL_CERT_BY_CODE.clear()
    app.dependency_overrides[get_required_current_user] = _admin_user

    try:
        client = TestClient(app)
        with patch("app.modules.certificates.service._get_user_passed_exercise_ids", return_value=set()):
            res_issue = client.post(
                "/api/v1/certificates/issue",
                json={
                    "track_id": "sql-foundations",
                    "track_title": "1. Fundamentos de SQL",
                    "recipient_name": "Erick Bonilla",
                    "total_exercises": 24,
                    "qa_preview": True,
                    "verify_base_url": "https://qurio.dev",
                },
            )
        assert res_issue.status_code == 200
        data = res_issue.json()
        code = data["verification_code"]
        assert code.startswith("QURIO-QA-")
        assert len(code.split("-")[-1]) == 16  # 64 bits de entropía criptográfica
        assert data["is_qa_preview"] is True
        # SEC-05: ignora verify_base_url externo y usa PUBLIC_APP_URL del servidor
        assert data["verify_url"] == f"http://localhost:5173/verify/{code}"
        assert data["linkedin_url"].startswith("https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME")
        assert len(data["sha256_hash"]) == 64
        assert data["modules_count"] == 4
        assert len(data["validated_skills"]) >= 5

        # Verificación pública sin autenticación (ignorando Origin manipulado)
        res_verify = client.get(
            f"/api/v1/certificates/{code}",
            headers={"Origin": "https://evil.example"},
        )
        assert res_verify.status_code == 200
        assert res_verify.json()["recipient_name"] == "Erick Bonilla"
        assert res_verify.json()["verify_url"] == f"http://localhost:5173/verify/{code}"

        # Descarga PDF vectorial real
        res_pdf = client.get(
            f"/api/v1/certificates/{code}/pdf",
            headers={"Origin": "https://evil.example"},
        )
        assert res_pdf.status_code == 200
        assert res_pdf.headers["content-type"] == "application/pdf"
        assert res_pdf.headers["x-content-type-options"] == "nosniff"
        assert res_pdf.content.startswith(b"%PDF-")

        # QR SVG vectorial público con CSP, nosniff y Cache-Control seguro
        res_qr = client.get(
            f"/api/v1/certificates/{code}/qr.svg",
            headers={"Origin": "https://evil.example"},
        )
        assert res_qr.status_code == 200
        assert res_qr.headers["content-type"].startswith("image/svg+xml")
        assert res_qr.headers["content-security-policy"] == "default-src 'none'; sandbox"
        assert res_qr.headers["x-content-type-options"] == "nosniff"
        assert "immutable" in res_qr.headers["cache-control"]
        assert b"<svg" in res_qr.content
    finally:
        app.dependency_overrides.clear()


def test_admin_can_reveal_solution_without_two_failed_attempts():
    client = TestClient(app)
    app.dependency_overrides[get_optional_current_user] = _student_user
    try:
        res_student = client.post(
            "/api/v1/exercises/e0000000-0000-0000-0000-000000000001/reveal-solution",
            json={"failed_attempts": 0},
        )
        assert res_student.status_code == 400

        app.dependency_overrides[get_optional_current_user] = _admin_user
        res_admin = client.post(
            "/api/v1/exercises/e0000000-0000-0000-0000-000000000001/reveal-solution",
            json={"failed_attempts": 0},
        )
        assert res_admin.status_code == 200
        assert "solution_query" in res_admin.json()
    finally:
        app.dependency_overrides.clear()


def test_sec02_postgrest_injection_blocked_in_certificates_and_curriculum(monkeypatch):
    """SEC-02: Rechaza parámetros con &, comas, paréntesis u operadores PostgREST y usa params={}."""
    import asyncio
    from unittest.mock import AsyncMock
    from app.core.config import settings
    from app.modules.certificates.service import get_certificate_by_code
    from app.modules.curriculum.repository import ExerciseRepository

    monkeypatch.setattr(settings, "SUPABASE_URL", "https://example.supabase.co")
    monkeypatch.setattr(settings, "SUPABASE_SERVICE_ROLE_KEY", "test-service-key")

    mock_get = AsyncMock()
    mock_client_instance = AsyncMock()
    mock_client_instance.get = mock_get
    mock_client_instance.__aenter__.return_value = mock_client_instance
    mock_client_instance.__aexit__.return_value = False

    malicious_codes = [
        "QURIO-2026-ABCDEF&or=(verification_code.neq.null)",
        "QURIO-2026-ABCDEF,id.eq.1",
        "../../rest/v1/user_profiles",
        "QURIO-2026-ABCDEF?select=*",
    ]

    with patch("app.modules.certificates.service.httpx.AsyncClient", return_value=mock_client_instance):
        for bad in malicious_codes:
            res = asyncio.run(get_certificate_by_code(bad))
            assert res is None, f"Debió rechazarse código malicioso: {bad}"
        assert mock_get.call_count == 0

    repo = ExerciseRepository()
    malicious_ids = [
        "e0000000-0000-0000-0000-000000000001&select=*",
        "x,or=(id.neq.null)",
        "../admin",
        "id.eq.1;DROP",
    ]
    with patch("app.modules.curriculum.repository.httpx.AsyncClient", return_value=mock_client_instance):
        for bad_id in malicious_ids:
            res = asyncio.run(repo.get_internal_for_evaluation(bad_id))
            assert res is None, f"Debió rechazarse exercise_id malicioso: {bad_id}"
        assert mock_get.call_count == 0
        # Legítimo: debe pasar params={} estructurado y nunca interpolar en la URL
        fake_resp = AsyncMock()
        fake_resp.status_code = 200
        fake_resp.json = lambda: []
        mock_get.return_value = fake_resp
        asyncio.run(repo.get_internal_for_evaluation("e0000000-0000-0000-0000-000000000001"))
        assert mock_get.call_count == 1
        called_url = mock_get.call_args.args[0]
        called_params = mock_get.call_args.kwargs.get("params")
        assert called_url.endswith("/rest/v1/exercises")
        assert "?" not in called_url
        assert called_params["id"] == "eq.e0000000-0000-0000-0000-000000000001"


def test_sec05_qr_rate_limit_enforced(monkeypatch):
    """SEC-05: Exceder CERTIFICATE_RATE_LIMIT_PER_MINUTE en /qr.svg retorna HTTP 429."""
    from app.core.config import settings
    from app.core.rate_limit import rate_limiter

    _LOCAL_CERT_BY_KEY.clear()
    _LOCAL_CERT_BY_CODE.clear()
    rate_limiter._history.clear()
    monkeypatch.setattr(settings, "CERTIFICATE_RATE_LIMIT_PER_MINUTE", 2)
    app.dependency_overrides[get_required_current_user] = _admin_user
    try:
        client = TestClient(app)
        with patch("app.modules.certificates.service._get_user_passed_exercise_ids", return_value=set()):
            res_issue = client.post(
                "/api/v1/certificates/issue",
                json={
                    "track_id": "sql-foundations",
                    "track_title": "1. Fundamentos de SQL",
                    "total_exercises": 24,
                    "qa_preview": True,
                },
            )
        code = res_issue.json()["verification_code"]
        assert client.get(f"/api/v1/certificates/{code}/qr.svg").status_code == 200
        assert client.get(f"/api/v1/certificates/{code}/qr.svg").status_code == 200
        res_429 = client.get(f"/api/v1/certificates/{code}/qr.svg")
        assert res_429.status_code == 429
        assert "retry-after" in res_429.headers
    finally:
        rate_limiter._history.clear()
        app.dependency_overrides.clear()

