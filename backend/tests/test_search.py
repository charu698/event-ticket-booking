import pytest

from tests.conftest import event_payload

EVENTS = [
    dict(code="ROCK", name="Rock Night", venue="Arena Hall", category="concert",
         starts_at="2027-02-10T19:00:00Z", price=50),
    dict(code="PYCON", name="PyCon India", venue="Convention Centre", category="conference",
         starts_at="2027-03-15T09:00:00Z", price=120),
    dict(code="CUP", name="Cup Final", venue="City Stadium", category="sports",
         starts_at="2027-04-20T16:00:00Z", price=80),
    dict(code="HAMLET", name="Hamlet", venue="Royal Theatre", category="theatre",
         starts_at="2027-05-05T18:30:00Z", price=35),
    dict(code="OLD", name="Old Rock Show", venue="Arena Hall", category="concert",
         starts_at="2026-11-01T19:00:00Z", price=20),
]


@pytest.fixture
def seeded(client, admin_headers, clock):
    for event in EVENTS:
        client.post("/api/events", json=event_payload(**event), headers=admin_headers)


def _codes(client, headers, **params) -> list[str]:
    response = client.get("/api/events/search", params=params, headers=headers)
    assert response.status_code == 200
    return [event["code"] for event in response.json()]


def test_search_without_filters_returns_all_upcoming(client, user_headers, seeded):
    assert _codes(client, user_headers) == ["ROCK", "PYCON", "CUP", "HAMLET"]


def test_search_by_name_is_case_insensitive_partial_match(client, user_headers, seeded):
    assert _codes(client, user_headers, name="rock") == ["ROCK"]


def test_search_by_venue(client, user_headers, seeded):
    assert _codes(client, user_headers, venue="stadium") == ["CUP"]


def test_search_by_category(client, user_headers, seeded):
    assert _codes(client, user_headers, category="theatre") == ["HAMLET"]


def test_search_by_date_range(client, user_headers, seeded):
    codes = _codes(
        client, user_headers, date_from="2027-03-01T00:00:00Z", date_to="2027-04-30T23:59:59Z"
    )
    assert codes == ["PYCON", "CUP"]


def test_search_by_price_range(client, user_headers, seeded):
    assert _codes(client, user_headers, min_price=40, max_price=90) == ["ROCK", "CUP"]


def test_search_combines_filters(client, user_headers, seeded):
    assert _codes(client, user_headers, venue="hall", category="concert", max_price=60) == ["ROCK"]


def test_search_rejects_unknown_category(client, user_headers, seeded):
    response = client.get("/api/events/search", params={"category": "opera"}, headers=user_headers)
    assert response.status_code == 422


def test_search_rejects_inverted_price_range(client, user_headers, seeded):
    response = client.get(
        "/api/events/search", params={"min_price": 100, "max_price": 10}, headers=user_headers
    )
    assert response.status_code == 400
    assert response.json()["detail"] == "min_price cannot be greater than max_price"


def test_search_requires_authentication(client, seeded):
    assert client.get("/api/events/search").status_code == 401


def test_search_rejects_inverted_date_range(client, user_headers, seeded):
    response = client.get(
        "/api/events/search",
        params={"date_from": "2027-05-01T00:00:00Z", "date_to": "2027-01-01T00:00:00Z"},
        headers=user_headers,
    )
    assert response.status_code == 400
    assert response.json()["detail"] == "date_from cannot be after date_to"
