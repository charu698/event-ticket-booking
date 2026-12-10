def test_register_creates_user_and_hides_password(client):
    response = client.post(
        "/api/auth/register",
        json={"name": "Asha", "email": "asha@example.com", "password": "secret123"},
    )

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "asha@example.com"
    assert body["name"] == "Asha"
    assert body["is_admin"] is False
    assert "password" not in body
    assert "password_hash" not in body


def test_register_rejects_duplicate_email(client):
    payload = {"name": "Asha", "email": "asha@example.com", "password": "secret123"}
    client.post("/api/auth/register", json=payload)

    response = client.post("/api/auth/register", json={**payload, "email": "ASHA@example.com"})

    assert response.status_code == 409
    assert response.json()["detail"] == "Email is already registered"


def _register(client, email="asha@example.com", password="secret123"):
    client.post(
        "/api/auth/register", json={"name": "Asha", "email": email, "password": password}
    )


def test_login_returns_bearer_token_and_user(client):
    _register(client)

    response = client.post(
        "/api/auth/login", json={"email": "asha@example.com", "password": "secret123"}
    )

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]
    assert body["user"]["email"] == "asha@example.com"


def test_login_rejects_wrong_password(client):
    _register(client)

    response = client.post(
        "/api/auth/login", json={"email": "asha@example.com", "password": "wrong-pass"}
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_login_rejects_unknown_email(client):
    response = client.post(
        "/api/auth/login", json={"email": "nobody@example.com", "password": "secret123"}
    )

    assert response.status_code == 401
