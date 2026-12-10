import warnings
from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import update

with warnings.catch_warnings():
    # Starlette warns about httpx at import time; it is not actionable for this project.
    warnings.simplefilter("ignore")
    from fastapi.testclient import TestClient

from app.config import Settings
from app.dependencies import get_clock
from app.main import create_app
from app.models import User


@pytest.fixture
def settings(tmp_path):
    return Settings(
        database_url=f"sqlite:///{tmp_path / 'test.db'}",
        jwt_secret="test-secret-key-that-is-at-least-32-bytes",
    )


@pytest.fixture
def app(settings):
    return create_app(settings)


@pytest.fixture
def client(app):
    with TestClient(app) as test_client:
        yield test_client


def register_and_login(client, email: str, password: str = "secret123") -> dict[str, str]:
    """Register a user, log in, and return the Authorization header for them."""
    client.post(
        "/api/auth/register", json={"name": email.split("@")[0], "email": email, "password": password}
    )
    token = client.post("/api/auth/login", json={"email": email, "password": password}).json()[
        "access_token"
    ]
    return {"Authorization": f"Bearer {token}"}


class FakeClock:
    """A controllable clock so tests can move time past an event's start."""

    def __init__(self, now: datetime):
        self.now = now

    def __call__(self) -> datetime:
        return self.now

    def advance(self, **delta) -> None:
        self.now += timedelta(**delta)


@pytest.fixture
def clock(app):
    fake = FakeClock(datetime(2027, 1, 1, 12, 0, tzinfo=timezone.utc))
    app.dependency_overrides[get_clock] = lambda: fake
    return fake


@pytest.fixture
def user_headers(client):
    return register_and_login(client, "user@example.com")


@pytest.fixture
def admin_headers(client, app):
    headers = register_and_login(client, "admin@example.com")
    with app.state.session_factory() as session:
        session.execute(update(User).where(User.email == "admin@example.com").values(is_admin=True))
        session.commit()
    return headers


def event_payload(**overrides) -> dict:
    payload = {
        "code": "ROCK-2027",
        "name": "Rock Night",
        "venue": "Arena Hall",
        "category": "concert",
        "starts_at": "2027-03-01T19:00:00Z",
        "price": 49.5,
        "seats_available": 100,
    }
    return {**payload, **overrides}
