"""Command-line helpers: bootstrap an admin account and load demo events.

    python -m app.cli create-admin --email admin@example.com --password admin123
    python -m app.cli seed
"""

import argparse
from datetime import datetime, timedelta

from pydantic import EmailStr, TypeAdapter
from pydantic import ValidationError as PydanticValidationError
from sqlalchemy import func, select

from app.clock import as_naive_utc, utc_now
from app.config import Settings
from app.database import build_session_factory
from app.models import Category, Event, User
from app.security import hash_password

DEMO_EVENTS = [
    ("ROCK-NIGHT", "Rock Night Live", "Arena Hall, Mumbai", Category.CONCERT, 7, 1499, 120),
    ("PYCON-IN", "PyCon India", "Convention Centre, Bengaluru", Category.CONFERENCE, 21, 2500, 300),
    ("IPL-FINAL", "Cricket League Final", "Wankhede Stadium, Mumbai", Category.SPORTS, 35, 3200, 500),
    ("HAMLET", "Hamlet", "Prithvi Theatre, Mumbai", Category.THEATRE, 12, 800, 60),
    ("JAZZ-EVE", "Jazz by the Bay", "NCPA, Mumbai", Category.CONCERT, 3, 1200, 4),
    ("REACT-CONF", "React Summit", "Hyderabad International Convention Centre", Category.CONFERENCE, 50, 1800, 250),
    ("ISL-DERBY", "Football Derby", "Salt Lake Stadium, Kolkata", Category.SPORTS, 28, 650, 0),
]


def _validated_email(email: str) -> str:
    """Apply the same email rules as the API so the admin can actually log in."""
    try:
        return TypeAdapter(EmailStr).validate_python(email).lower()
    except PydanticValidationError:
        raise SystemExit(f"{email} is not a valid email address") from None


def create_admin(session_factory, email: str, password: str, name: str) -> User:
    email = _validated_email(email)
    with session_factory() as session:
        user = session.scalar(select(User).where(User.email == email))
        if user is None:
            user = User(name=name, email=email, password_hash=hash_password(password))
            session.add(user)
        user.is_admin = True
        session.commit()
        return user


def seed_demo_events(session_factory, now: datetime) -> int:
    with session_factory() as session:
        if session.scalar(select(func.count(Event.id))):
            return 0
        start = as_naive_utc(now).replace(hour=13, minute=30, second=0, microsecond=0)
        for code, name, venue, category, days, price, seats in DEMO_EVENTS:
            session.add(
                Event(
                    code=code,
                    name=name,
                    venue=venue,
                    category=category,
                    starts_at=start + timedelta(days=days),
                    price=price,
                    seats_available=seats,
                )
            )
        session.commit()
        return len(DEMO_EVENTS)


def main(argv: list[str] | None = None, settings: Settings | None = None, now=None) -> None:
    parser = argparse.ArgumentParser(prog="python -m app.cli")
    commands = parser.add_subparsers(dest="command", required=True)
    admin = commands.add_parser("create-admin", help="create an admin or promote a user")
    admin.add_argument("--email", required=True)
    admin.add_argument("--password", required=True)
    admin.add_argument("--name", default="Admin")
    commands.add_parser("seed", help="load demo events into an empty database")
    args = parser.parse_args(argv)

    session_factory = build_session_factory((settings or Settings()).database_url)
    if args.command == "create-admin":
        user = create_admin(session_factory, args.email, args.password, args.name)
        print(f"{user.email} is now an admin")
    else:
        added = seed_demo_events(session_factory, now or utc_now())
        print(f"Added {added} demo events")


if __name__ == "__main__":  # pragma: no cover
    main()
