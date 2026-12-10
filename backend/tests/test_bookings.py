import pytest

from tests.conftest import event_payload, register_and_login


@pytest.fixture
def event(client, admin_headers, clock):
    payload = event_payload(price=25.5, seats_available=10, starts_at="2027-03-01T19:00:00Z")
    return client.post("/api/events", json=payload, headers=admin_headers).json()


def _book(client, headers, event_id, tickets):
    return client.post(f"/api/events/{event_id}/book", json={"tickets": tickets}, headers=headers)


def _seats_left(client, headers, event_id) -> int:
    events = client.get("/api/events", headers=headers).json()
    return next(e["seats_available"] for e in events if e["id"] == event_id)


def test_booking_reserves_seats_and_records_total_price(client, user_headers, event):
    response = _book(client, user_headers, event["id"], 3)

    assert response.status_code == 201
    booking = response.json()
    assert booking["tickets"] == 3
    assert booking["total_price"] == 76.5
    assert booking["status"] == "confirmed"
    assert booking["event"]["id"] == event["id"]
    assert booking["booked_at"].startswith("2027-01-01T12:00:00")
    assert _seats_left(client, user_headers, event["id"]) == 7


@pytest.mark.parametrize("tickets", [0, -2, 1.5, "two", None])
def test_booking_rejects_invalid_ticket_counts(client, user_headers, event, tickets):
    response = _book(client, user_headers, event["id"], tickets)

    assert response.status_code == 422
    assert "Tickets must be a whole number of at least 1" in str(response.json()["detail"])
    assert _seats_left(client, user_headers, event["id"]) == 10


def test_booking_rejects_more_tickets_than_available(client, user_headers, event):
    response = _book(client, user_headers, event["id"], 11)

    assert response.status_code == 400
    assert response.json()["detail"] == "Only 10 seats are available"
    assert _seats_left(client, user_headers, event["id"]) == 10


def test_booking_can_take_the_last_seats(client, user_headers, event):
    assert _book(client, user_headers, event["id"], 10).status_code == 201

    response = _book(client, user_headers, event["id"], 1)

    assert response.status_code == 400
    assert response.json()["detail"] == "This event is sold out"


def test_booking_rejected_once_event_has_started(client, user_headers, event, clock):
    clock.advance(days=60)

    response = _book(client, user_headers, event["id"], 1)

    assert response.status_code == 400
    assert response.json()["detail"] == "This event has already started"


def test_booking_unknown_event_returns_404(client, user_headers, clock):
    assert _book(client, user_headers, 999, 1).status_code == 404


def test_booking_requires_authentication(client, event):
    assert client.post(f"/api/events/{event['id']}/book", json={"tickets": 1}).status_code == 401


def test_total_price_uses_price_at_booking_time(client, admin_headers, user_headers, event):
    _book(client, user_headers, event["id"], 2)
    client.put(
        f"/api/events/{event['id']}",
        json=event_payload(price=100, seats_available=8, starts_at=event["starts_at"]),
        headers=admin_headers,
    )

    bookings = client.get("/api/bookings/me", headers=user_headers).json()

    assert bookings[0]["total_price"] == 51.0


def test_my_bookings_lists_only_my_bookings_newest_first(client, user_headers, event, clock):
    other_headers = register_and_login(client, "other@example.com")
    _book(client, user_headers, event["id"], 1)
    clock.advance(minutes=5)
    _book(client, user_headers, event["id"], 2)
    _book(client, other_headers, event["id"], 4)

    response = client.get("/api/bookings/me", headers=user_headers)

    assert response.status_code == 200
    assert [b["tickets"] for b in response.json()] == [2, 1]


def _booking(client, headers, event_id, tickets=2) -> dict:
    return _book(client, headers, event_id, tickets).json()


def test_owner_can_cancel_booking_and_seats_are_returned(client, user_headers, event):
    booking = _booking(client, user_headers, event["id"], 4)

    response = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)

    assert response.status_code == 200
    assert response.json()["status"] == "cancelled"
    assert _seats_left(client, user_headers, event["id"]) == 10


def test_only_the_booking_owner_can_cancel(client, user_headers, event):
    booking = _booking(client, user_headers, event["id"])
    other_headers = register_and_login(client, "other@example.com")

    response = client.post(f"/api/bookings/{booking['id']}/cancel", headers=other_headers)

    assert response.status_code == 403
    assert response.json()["detail"] == "You can only cancel your own bookings"
    assert _seats_left(client, user_headers, event["id"]) == 8


def test_booking_cannot_be_cancelled_twice(client, user_headers, event):
    booking = _booking(client, user_headers, event["id"])
    client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)

    response = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)

    assert response.status_code == 400
    assert response.json()["detail"] == "This booking is already cancelled"
    assert _seats_left(client, user_headers, event["id"]) == 10


def test_booking_cannot_be_cancelled_after_event_starts(
    client, admin_headers, user_headers, event, clock
):
    booking = _booking(client, user_headers, event["id"])
    clock.advance(days=60)

    response = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)

    assert response.status_code == 400
    assert response.json()["detail"] == "Bookings cannot be cancelled after the event has started"


def test_cancel_unknown_booking_returns_404(client, user_headers, clock):
    response = client.post("/api/bookings/999/cancel", headers=user_headers)

    assert response.status_code == 404
    assert response.json()["detail"] == "Booking not found"


def _add_seats(client, headers, event_id, seats):
    return client.post(f"/api/events/{event_id}/add-seats", json={"seats": seats}, headers=headers)


def test_admin_can_add_seats(client, admin_headers, event):
    response = _add_seats(client, admin_headers, event["id"], 15)

    assert response.status_code == 200
    assert response.json()["seats_available"] == 25


def test_adding_seats_reopens_a_sold_out_event(client, admin_headers, user_headers, event):
    _book(client, user_headers, event["id"], 10)
    _add_seats(client, admin_headers, event["id"], 2)

    assert _book(client, user_headers, event["id"], 2).status_code == 201


@pytest.mark.parametrize("seats", [0, -3, 2.5, "many"])
def test_add_seats_rejects_invalid_counts(client, admin_headers, user_headers, event, seats):
    response = _add_seats(client, admin_headers, event["id"], seats)

    assert response.status_code == 422
    assert "Seats must be a whole number of at least 1" in str(response.json()["detail"])
    assert _seats_left(client, user_headers, event["id"]) == 10


def test_add_seats_requires_admin(client, user_headers, event):
    assert _add_seats(client, user_headers, event["id"], 5).status_code == 403


def test_add_seats_to_unknown_event_returns_404(client, admin_headers, clock):
    assert _add_seats(client, admin_headers, 999, 5).status_code == 404


def test_booking_fails_cleanly_when_seats_are_taken_concurrently(
    client, app, user_headers, event, monkeypatch
):
    from app.services.event_service import EventService

    monkeypatch.setattr(EventService, "reserve_seats", lambda self, event, seats: False)

    response = _book(client, user_headers, event["id"], 2)

    assert response.status_code == 409
    assert response.json()["detail"] == "Those seats were just taken, please try again"
    assert client.get("/api/bookings/me", headers=user_headers).json() == []


def test_deleting_an_event_removes_its_bookings(client, admin_headers, user_headers, event):
    _book(client, user_headers, event["id"], 2)

    client.delete(f"/api/events/{event['id']}", headers=admin_headers)

    assert client.get("/api/bookings/me", headers=user_headers).json() == []
