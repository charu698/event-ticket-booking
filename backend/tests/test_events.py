from tests.conftest import event_payload


def test_admin_can_create_event(client, admin_headers, clock):
    response = client.post("/api/events", json=event_payload(), headers=admin_headers)

    assert response.status_code == 201
    body = response.json()
    assert body["id"] > 0
    assert body["code"] == "ROCK-2027"
    assert body["category"] == "concert"
    assert body["price"] == 49.5
    assert body["seats_available"] == 100
    assert body["starts_at"].startswith("2027-03-01T19:00:00")


def test_create_event_requires_authentication(client, clock):
    response = client.post("/api/events", json=event_payload())

    assert response.status_code == 401


def test_create_event_requires_admin(client, user_headers, clock):
    response = client.post("/api/events", json=event_payload(), headers=user_headers)

    assert response.status_code == 403
    assert response.json()["detail"] == "Admin access required"


def test_create_event_rejects_duplicate_code(client, admin_headers, clock):
    client.post("/api/events", json=event_payload(), headers=admin_headers)

    response = client.post(
        "/api/events", json=event_payload(name="Another"), headers=admin_headers
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "Event code 'ROCK-2027' is already in use"
