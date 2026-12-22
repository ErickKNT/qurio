import pytest
from fastapi.testclient import TestClient

from app.core.auth import AuthenticatedUser, get_required_current_user
from app.main import app
from app.modules.profiles import service as profile_service

client = TestClient(app)


def _mock_user(user_id: str, email: str) -> AuthenticatedUser:
    return AuthenticatedUser(
        id=user_id,
        email=email,
        app_metadata={"role": "student"},
    )


@pytest.fixture(autouse=True)
def reset_local_profile_store(monkeypatch):
    profile_service._LOCAL_SHARING_BY_USER.clear()
    profile_service._LOCAL_PROFILE_BY_USER.clear()
    # Evitar llamadas de red reales a Supabase durante los unit tests
    monkeypatch.setattr(profile_service.settings, "SUPABASE_URL", "")
    monkeypatch.setattr(profile_service.settings, "SUPABASE_SERVICE_ROLE_KEY", "")
    yield
    app.dependency_overrides.pop(get_required_current_user, None)
    profile_service._LOCAL_SHARING_BY_USER.clear()
    profile_service._LOCAL_PROFILE_BY_USER.clear()


def test_slug_validation_rejects_invalid_and_reserved_slugs():
    user = _mock_user("11111111-1111-1111-1111-111111111111", "ana@ejemplo.com")
    app.dependency_overrides[get_required_current_user] = lambda: user

    for bad_slug in ["ab", "bad--slug", "-leading", "trailing-", "has space", "admin", "verify", "qurio"]:
        resp = client.patch(
            "/api/v1/profiles/me/sharing",
            json={"is_public_profile": True, "public_slug": bad_slug},
        )
        assert resp.status_code == 422, f"Slug '{bad_slug}' debería fallar con 422, obtuvo {resp.status_code}"


def test_enable_update_and_conflict_on_duplicate_slug():
    user_a = _mock_user("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "alice@correo.com")
    user_b = _mock_user("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", "bob@correo.com")

    # User A activa su perfil público
    app.dependency_overrides[get_required_current_user] = lambda: user_a
    resp_a = client.patch(
        "/api/v1/profiles/me/sharing",
        json={"is_public_profile": True, "public_slug": "alice-sql"},
    )
    assert resp_a.status_code == 200
    data_a = resp_a.json()
    assert data_a["is_public_profile"] is True
    assert data_a["public_slug"] == "alice-sql"
    assert data_a["public_url"].endswith("/u/alice-sql")

    # User B intenta reclamar el mismo slug (case-insensitive)
    app.dependency_overrides[get_required_current_user] = lambda: user_b
    resp_conflict = client.patch(
        "/api/v1/profiles/me/sharing",
        json={"is_public_profile": True, "public_slug": "ALICE-SQL"},
    )
    assert resp_conflict.status_code == 409


def test_public_profile_endpoint_respects_privacy_and_excludes_sensitive_fields():
    user = _mock_user("cccccccc-cccc-cccc-cccc-cccccccccccc", "secreto@gmail.com")
    profile_service._LOCAL_PROFILE_BY_USER[user.id] = {
        "id": user.id,
        "display_name": "Carlos Mendoza",
        "username": "secreto",
        "avatar_url": None,
        "bio": "Aprendiendo PostgreSQL 16",
        "level": 4,
        "xp": 1200,
        "current_streak_days": 7,
        "max_streak_days": 14,
        "created_at": "2026-01-10T00:00:00+00:00",
    }
    app.dependency_overrides[get_required_current_user] = lambda: user

    # Activar perfil público
    enable_resp = client.patch(
        "/api/v1/profiles/me/sharing",
        json={"is_public_profile": True, "public_slug": "carlos-mendoza"},
    )
    assert enable_resp.status_code == 200

    # Lectura pública exitosa
    pub_resp = client.get("/api/v1/profiles/public/carlos-mendoza")
    assert pub_resp.status_code == 200
    body = pub_resp.json()
    assert body["public_slug"] == "carlos-mendoza"
    assert body["display_name"] == "Carlos Mendoza"
    assert len(body["tracks"]) == 4

    # Invariante estricta: sin email, sin user_id/id, sin username, sin submitted_sql
    forbidden_keys = {"email", "user_id", "id", "username", "role", "submitted_sql"}
    assert forbidden_keys.isdisjoint(set(body.keys()))
    assert "secreto@gmail.com" not in pub_resp.text

    # Desactivar perfil -> 404 genérico
    disable_resp = client.patch(
        "/api/v1/profiles/me/sharing",
        json={"is_public_profile": False},
    )
    assert disable_resp.status_code == 200

    priv_resp = client.get("/api/v1/profiles/public/carlos-mendoza")
    assert priv_resp.status_code == 404

    # Slug inexistente -> mismo 404
    missing_resp = client.get("/api/v1/profiles/public/no-existe-123")
    assert missing_resp.status_code == 404
