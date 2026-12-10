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


def test_create_event_validates_fields(client, admin_headers, clock):
    invalid_payloads = [
        event_payload(category="opera"),
        event_payload(price=-1),
        event_payload(seats_available=-5),
        event_payload(name=""),
    ]

    for payload in invalid_payloads:
        response = client.post("/api/events", json=payload, headers=admin_headers)
        assert response.status_code == 422, payload


def test_list_events_returns_only_upcoming_sorted_by_date(
    client, admin_headers, user_headers, clock
):
    client.post(
        "/api/events",
        json=event_payload(code="LATER", starts_at="2027-05-01T10:00:00Z"),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=event_payload(code="SOON", starts_at="2027-02-01T10:00:00Z"),
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json=event_payload(code="PAST", starts_at="2026-12-01T10:00:00Z"),
        headers=admin_headers,
    )

    response = client.get("/api/events", headers=user_headers)

    assert response.status_code == 200
    assert [event["code"] for event in response.json()] == ["SOON", "LATER"]


def test_list_events_requires_authentication(client, clock):
    assert client.get("/api/events").status_code == 401
