from datetime import datetime, timezone

from sqlalchemy import func, select

from app.cli import main
from app.database import build_session_factory
from app.models import Event, User
from app.security import verify_password


def _session_factory(settings):
    return build_session_factory(settings.database_url)


def test_create_admin_creates_a_new_admin_user(settings, capsys):
    main(["create-admin", "--email", "Boss@Example.com", "--password", "secret123"], settings)

    with _session_factory(settings)() as session:
        user = session.scalar(select(User).where(User.email == "boss@example.com"))
    assert user.is_admin
    assert verify_password("secret123", user.password_hash)
    assert "boss@example.com is now an admin" in capsys.readouterr().out


def test_create_admin_promotes_an_existing_user(settings, client):
    client.post(
        "/api/auth/register",
        json={"name": "Asha", "email": "asha@example.com", "password": "secret123"},
    )

    main(["create-admin", "--email", "asha@example.com", "--password", "ignored1"], settings)

    with _session_factory(settings)() as session:
        user = session.scalar(select(User).where(User.email == "asha@example.com"))
    assert user.is_admin
    assert user.name == "Asha"
    assert verify_password("secret123", user.password_hash)


def test_seed_adds_demo_events_once(settings):
    now = datetime(2027, 1, 1, tzinfo=timezone.utc)

    main(["seed"], settings, now=now)
    main(["seed"], settings, now=now)

    with _session_factory(settings)() as session:
        count = session.scalar(select(func.count(Event.id)))
        upcoming = session.scalar(select(func.count(Event.id)).where(Event.starts_at > now.replace(tzinfo=None)))
    assert count >= 6
    assert upcoming == count


def test_create_admin_rejects_emails_the_login_endpoint_would_refuse(settings):
    import pytest

    with pytest.raises(SystemExit, match="not a valid email"):
        main(["create-admin", "--email", "admin@tickethub.local", "--password", "secret123"], settings)

    with _session_factory(settings)() as session:
        assert session.scalar(select(func.count(User.id))) == 0
