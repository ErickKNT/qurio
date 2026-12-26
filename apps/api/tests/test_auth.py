import pytest
import time
import jwt
from unittest.mock import MagicMock, patch
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi import HTTPException

from app.core.config import settings
from app.core.auth import (
    AuthenticatedUser,
    decode_jwt_token,
    get_optional_current_user,
    get_required_current_user,
    reset_jwks_cache_for_tests,
)


@pytest.fixture(autouse=True)
def _clean_jwks_cache():
    reset_jwks_cache_for_tests()
    yield
    reset_jwks_cache_for_tests()


@pytest.fixture
def ec_key_pair():
    """Genera un par de claves curvas elípticas EC SECP256R1 (P-256) para tests."""
    private_key = ec.generate_private_key(ec.SECP256R1())
    public_key = private_key.public_key()
    return private_key, public_key


@pytest.fixture
def make_valid_token(ec_key_pair):
    """Crea un token ES256 firmado con la clave privada de prueba."""
    private_key, _ = ec_key_pair

    def _token(
        sub="usr_12345678-0000-0000-0000-000000000001",
        email="student@qurio.dev",
        role="authenticated",
        exp_delta=3600,
        aud="authenticated",
        iss=None,
    ):
        payload = {
            "sub": sub,
            "email": email,
            "role": role,
            "aud": aud,
            "iss": iss or settings.SUPABASE_JWT_ISSUER,
            "exp": int(time.time()) + exp_delta,
        }
        headers = {"kid": "test-key-id", "alg": "ES256"}
        return jwt.encode(payload, private_key, algorithm="ES256", headers=headers)

    return _token


@pytest.mark.asyncio
async def test_guest_user_when_no_authorization_header():
    """Sin encabezado Authorization, se retorna un usuario invitado seguro."""
    user = await get_optional_current_user(None)
    assert user.is_guest is True
    assert user.id == "guest"
    assert user.role == "anon"


@pytest.mark.asyncio
async def test_required_user_rejects_guest():
    """get_required_current_user rechaza invitados con HTTP 401."""
    with pytest.raises(HTTPException) as exc_info:
        await get_required_current_user(None)
    assert exc_info.value.status_code == 401
    assert "requiere autenticación" in exc_info.value.detail


@pytest.mark.asyncio
async def test_valid_es256_token_decodes_successfully(ec_key_pair, make_valid_token):
    """Un token ES256 válido firmado se decodifica y asigna la identidad correcta."""
    _, public_key = ec_key_pair
    token = make_valid_token(sub="uuid-student-42", email="maria@qurio.dev")

    mock_signing_key = MagicMock()
    mock_signing_key.key = public_key

    mock_client = MagicMock()
    mock_client.get_signing_key_from_jwt.return_value = mock_signing_key

    with patch("app.core.auth.get_jwk_client", return_value=mock_client):
        user = await get_optional_current_user(f"Bearer {token}")
        assert user.is_guest is False
        assert user.id == "uuid-student-42"
        assert user.email == "maria@qurio.dev"
        assert user.role == "authenticated"


@pytest.mark.asyncio
async def test_expired_token_raises_401(ec_key_pair, make_valid_token):
    """Un token expirado lanza HTTP 401 con mensaje específico."""
    _, public_key = ec_key_pair
    expired_token = make_valid_token(exp_delta=-60)  # Expiró hace 60 segundos

    mock_signing_key = MagicMock()
    mock_signing_key.key = public_key
    mock_client = MagicMock()
    mock_client.get_signing_key_from_jwt.return_value = mock_signing_key

    with patch("app.core.auth.get_jwk_client", return_value=mock_client):
        with pytest.raises(HTTPException) as exc_info:
            await get_optional_current_user(f"Bearer {expired_token}")
        assert exc_info.value.status_code == 401
        assert "expirado" in exc_info.value.detail


@pytest.mark.asyncio
async def test_wrong_audience_raises_401(ec_key_pair, make_valid_token):
    """Un token con audience incorrecta es rechazado."""
    _, public_key = ec_key_pair
    wrong_aud_token = make_valid_token(aud="evil-aud")

    mock_signing_key = MagicMock()
    mock_signing_key.key = public_key
    mock_client = MagicMock()
    mock_client.get_signing_key_from_jwt.return_value = mock_signing_key

    with patch("app.core.auth.get_jwk_client", return_value=mock_client):
        with pytest.raises(HTTPException) as exc_info:
            await get_optional_current_user(f"Bearer {wrong_aud_token}")
        assert exc_info.value.status_code == 401


@pytest.mark.asyncio
async def test_malformed_header_raises_401():
    """Un encabezado que no sea Bearer <token> se rechaza."""
    with pytest.raises(HTTPException) as exc_info:
        await get_optional_current_user("Basic dXNlcjpwYXNz")
    assert exc_info.value.status_code == 401
    assert "Bearer" in exc_info.value.detail


def test_hs256_rejected_by_default_even_with_secret(monkeypatch):
    """Con ALLOW_HS256_TOKENS=False, HS256 debe rechazarse aunque exista SUPABASE_JWT_SECRET."""
    monkeypatch.setattr(settings, "SUPABASE_JWT_SECRET", "super-secret-for-test")
    monkeypatch.setattr(settings, "ALLOW_HS256_TOKENS", False)
    token = jwt.encode(
        {
            "sub": "usr-hs256-test",
            "aud": settings.SUPABASE_JWT_AUDIENCE,
            "iss": settings.SUPABASE_JWT_ISSUER,
            "exp": int(time.time()) + 3600,
        },
        "super-secret-for-test",
        algorithm="HS256",
    )
    with pytest.raises(HTTPException) as exc_info:
        decode_jwt_token(token)
    assert exc_info.value.status_code == 401


def test_get_client_ip_prevents_xff_spoofing(monkeypatch):
    """Ignora X-Forwarded-For cuando el peer no es proxy confiable y recorre de derecha a izquierda si sí lo es."""
    from types import SimpleNamespace
    from app.core.rate_limit import get_client_ip

    monkeypatch.setattr(settings, "TRUSTED_PROXIES", ["127.0.0.1", "10.0.0.1"])

    untrusted_req = SimpleNamespace(
        client=SimpleNamespace(host="203.0.113.50"),
        headers={"X-Forwarded-For": "198.51.100.99"},
    )
    assert get_client_ip(untrusted_req) == "203.0.113.50"

    trusted_req = SimpleNamespace(
        client=SimpleNamespace(host="127.0.0.1"),
        headers={"X-Forwarded-For": "198.51.100.7, 203.0.113.10, 10.0.0.1"},
    )
    assert get_client_ip(trusted_req) == "203.0.113.10"


@pytest.mark.asyncio
async def test_sec04_unknown_kid_cooldown_prevents_jwks_cache_busting(ec_key_pair):
    """SEC-04: Múltiples tokens concurrentes con kids desconocidos disparan a lo sumo 1 fetch JWKS."""
    import asyncio

    private_key, _ = ec_key_pair
    call_count = 0

    def slow_fail(_token):
        nonlocal call_count
        call_count += 1
        raise jwt.PyJWTError("Unable to find a signing key that matches")

    mock_client = MagicMock()
    mock_client.get_signing_key_from_jwt.side_effect = slow_fail

    def make_tok(kid: str) -> str:
        payload = {
            "sub": "attacker",
            "aud": settings.SUPABASE_JWT_AUDIENCE,
            "iss": settings.SUPABASE_JWT_ISSUER,
            "exp": int(time.time()) + 3600,
        }
        return jwt.encode(payload, private_key, algorithm="ES256", headers={"kid": kid, "alg": "ES256"})

    with patch("app.core.auth.get_jwk_client", return_value=mock_client):
        tasks = [get_optional_current_user(f"Bearer {make_tok(f'evil-kid-{i}')}") for i in range(10)]
        results = await asyncio.gather(*tasks, return_exceptions=True)

    assert all(isinstance(r, HTTPException) and r.status_code == 401 for r in results)
    assert call_count == 1, f"Se esperaba 1 solo fetch JWKS por cooldown, hubo {call_count}"


@pytest.mark.asyncio
async def test_sec04_slow_jwks_does_not_block_event_loop(ec_key_pair, make_valid_token):
    """SEC-04: Una llamada JWKS lenta corre en threadpool sin congelar otras corrutinas."""
    import asyncio

    _, public_key = ec_key_pair
    token = make_valid_token(sub="uuid-slow-jwks")

    def slow_get_key(_token):
        time.sleep(0.25)
        sk = MagicMock()
        sk.key = public_key
        return sk

    mock_client = MagicMock()
    mock_client.get_signing_key_from_jwt.side_effect = slow_get_key

    heartbeat_ticks = 0

    async def heartbeat():
        nonlocal heartbeat_ticks
        for _ in range(4):
            await asyncio.sleep(0.03)
            heartbeat_ticks += 1

    with patch("app.core.auth.get_jwk_client", return_value=mock_client):
        auth_task = asyncio.create_task(get_optional_current_user(f"Bearer {token}"))
        hb_task = asyncio.create_task(heartbeat())
        user, _ = await asyncio.gather(auth_task, hb_task)

    assert user.id == "uuid-slow-jwks"
    assert heartbeat_ticks == 4

