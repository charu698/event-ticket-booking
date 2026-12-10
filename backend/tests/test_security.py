from datetime import datetime, timezone

from app.clock import as_aware_utc, as_naive_utc, utc_now
from app.dependencies import get_clock
from app.security import create_access_token, decode_access_token, hash_password, verify_password

SECRET = "unit-test-secret-key-that-is-long-enough"


def test_password_hash_is_salted_and_verifiable():
    first, second = hash_password("secret123"), hash_password("secret123")

    assert first != second
    assert verify_password("secret123", first)
    assert not verify_password("wrong", first)


def test_token_round_trip_returns_subject():
    token = create_access_token("42", SECRET, "HS256", minutes=5)

    assert decode_access_token(token, SECRET, "HS256") == "42"


def test_expired_or_tampered_tokens_are_rejected():
    expired = create_access_token("42", SECRET, "HS256", minutes=-1)
    valid = create_access_token("42", SECRET, "HS256", minutes=5)

    assert decode_access_token(expired, SECRET, "HS256") is None
    assert decode_access_token(valid, "another-secret-key-that-is-long-enough", "HS256") is None


def test_clock_helpers_normalise_to_utc():
    ist = datetime.fromisoformat("2027-01-01T17:30:00+05:30")

    assert as_naive_utc(ist) == datetime(2027, 1, 1, 12, 0)
    assert as_aware_utc(datetime(2027, 1, 1, 12, 0)).tzinfo == timezone.utc
    assert get_clock()().tzinfo == timezone.utc
    assert abs((utc_now() - datetime.now(timezone.utc)).total_seconds()) < 5


def test_requests_with_invalid_token_are_rejected(client):
    response = client.get("/api/events", headers={"Authorization": "Bearer not-a-token"})

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid or expired token"
