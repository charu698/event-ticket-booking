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
