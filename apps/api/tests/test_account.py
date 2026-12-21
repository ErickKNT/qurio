from unittest.mock import AsyncMock, patch
import httpx
import pytest
from fastapi.testclient import TestClient

from app.core.auth import AuthenticatedUser, get_required_current_user
from app.core.config import settings
from app.main import app


def test_delete_my_account_requires_auth():
    client = TestClient(app)
    resp = client.delete("/api/v1/account/me")
    assert resp.status_code == 401


def test_delete_my_account_blocks_admin_self_delete():
    admin_user = AuthenticatedUser(
        id="00000000-0000-0000-0000-00000000a001",
        email="admin@qurio.dev",
        role="authenticated",
        app_metadata={"role": "admin"},
    )
    app.dependency_overrides[get_required_current_user] = lambda: admin_user
    try:
        client = TestClient(app)
        resp = client.delete("/api/v1/account/me")
        assert resp.status_code == 400
        assert "administrador" in resp.json()["detail"].lower()
    finally:
        app.dependency_overrides.clear()


def test_delete_my_account_deletes_student_via_supabase_admin_api(monkeypatch):
    student_user = AuthenticatedUser(
        id="00000000-0000-0000-0000-00000000b099",
        email="student@qurio.dev",
        role="authenticated",
        app_metadata={"provider": "email"},
    )
    monkeypatch.setattr(settings, "SUPABASE_URL", "https://mock.supabase.co")
    monkeypatch.setattr(settings, "SUPABASE_SERVICE_ROLE_KEY", "mock-service-role-key")

    mock_resp = httpx.Response(
        status_code=200,
        json={},
        request=httpx.Request("DELETE", f"https://mock.supabase.co/auth/v1/admin/users/{student_user.id}"),
    )

    app.dependency_overrides[get_required_current_user] = lambda: student_user
    try:
        with patch("app.modules.account.router.httpx.AsyncClient.delete", new=AsyncMock(return_value=mock_resp)) as mock_del:
            client = TestClient(app)
            resp = client.delete("/api/v1/account/me")
            assert resp.status_code == 200
            body = resp.json()
            assert body["deleted"] is True
            assert body["user_id"] == student_user.id
            mock_del.assert_awaited_once()
    finally:
        app.dependency_overrides.clear()
