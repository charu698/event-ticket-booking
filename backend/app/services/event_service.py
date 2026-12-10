from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.clock import as_naive_utc
from app.errors import ConflictError
from app.models import Event
from app.schemas import EventCreate


class EventService:
    def __init__(self, db: Session):
        self.db = db

    def create(self, data: EventCreate) -> Event:
        self._ensure_code_is_free(data.code)
        event = Event(**data.model_dump())
        event.starts_at = as_naive_utc(data.starts_at)
        self.db.add(event)
        self.db.commit()
        return event

    def list_upcoming(self, now: datetime) -> list[Event]:
        query = (
            select(Event)
            .where(Event.starts_at > as_naive_utc(now))
            .order_by(Event.starts_at, Event.id)
        )
        return list(self.db.scalars(query))

    def _ensure_code_is_free(self, code: str) -> None:
        if self.db.scalar(select(Event).where(Event.code == code)):
            raise ConflictError(f"Event code '{code}' is already in use")
