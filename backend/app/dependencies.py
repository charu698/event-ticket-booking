from collections.abc import Callable, Iterator
from datetime import datetime

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.clock import utc_now
from app.config import Settings
from app.errors import AuthenticationError, PermissionDeniedError
from app.models import User
from app.security import decode_access_token
from app.services.auth_service import AuthService
from app.services.booking_service import BookingService
from app.services.event_service import EventService

_bearer = HTTPBearer(auto_error=False)


def get_settings(request: Request) -> Settings:
    return request.app.state.settings


def get_clock() -> Callable[[], datetime]:
    return utc_now


def get_db(request: Request) -> Iterator[Session]:
    session = request.app.state.session_factory()
    try:
        yield session
    finally:
        session.close()


def get_auth_service(
    db: Session = Depends(get_db), settings: Settings = Depends(get_settings)
) -> AuthService:
    return AuthService(db, settings)


def get_event_service(db: Session = Depends(get_db)) -> EventService:
    return EventService(db)


def get_booking_service(
    db: Session = Depends(get_db), events: EventService = Depends(get_event_service)
) -> BookingService:
    return BookingService(db, events)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> User:
    if credentials is None:
        raise AuthenticationError("Not authenticated")
    subject = decode_access_token(
        credentials.credentials, settings.jwt_secret, settings.jwt_algorithm
    )
    user = db.get(User, int(subject)) if subject else None
    if user is None:
        raise AuthenticationError("Invalid or expired token")
    return user


def require_admin(user: User = Depends(get_current_user)) -> User:
    if not user.is_admin:
        raise PermissionDeniedError("Admin access required")
    return user
