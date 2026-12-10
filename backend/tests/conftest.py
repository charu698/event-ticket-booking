import warnings

import pytest

with warnings.catch_warnings():
    # Starlette warns about httpx at import time; it is not actionable for this project.
    warnings.simplefilter("ignore")
    from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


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
