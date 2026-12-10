from datetime import datetime

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.clock import as_naive_utc
from app.errors import ConflictError, NotFoundError, ValidationError
from app.models import Event
from app.schemas import EventFilters, EventInput


class EventService:
    def __init__(self, db: Session):
        self.db = db

    def create(self, data: EventInput) -> Event:
        self._ensure_code_is_free(data.code)
        event = Event()
        self._apply(event, data)
        self.db.add(event)
        self.db.commit()
        return event

    def get(self, event_id: int) -> Event:
        event = self.db.get(Event, event_id)
        if event is None:
            raise NotFoundError("Event not found")
        return event

    def update(self, event_id: int, data: EventInput) -> Event:
        event = self.get(event_id)
        if data.code != event.code:
            self._ensure_code_is_free(data.code)
        self._apply(event, data)
        self.db.commit()
        return event

    def delete(self, event_id: int) -> None:
        self.db.delete(self.get(event_id))
        self.db.commit()

    def add_seats(self, event_id: int, seats: int) -> Event:
        event = self.get(event_id)
        self.release_seats(event, seats)
        self.db.commit()
        self.db.refresh(event)
        return event

    def reserve_seats(self, event: Event, seats: int) -> bool:
        """Atomically take seats; False if another request took them first."""
        result = self.db.execute(
            update(Event)
            .where(Event.id == event.id, Event.seats_available >= seats)
            .values(seats_available=Event.seats_available - seats)
        )
        return result.rowcount == 1

    def release_seats(self, event: Event, seats: int) -> None:
        self.db.execute(
            update(Event)
            .where(Event.id == event.id)
            .values(seats_available=Event.seats_available + seats)
        )

    def list_upcoming(self, now: datetime) -> list[Event]:
        return self.search(EventFilters(), now)

    def search(self, filters: EventFilters, now: datetime) -> list[Event]:
        self._validate_ranges(filters)
        conditions = [Event.starts_at > as_naive_utc(now), *self._conditions_for(filters)]
        query = select(Event).where(*conditions).order_by(Event.starts_at, Event.id)
        return list(self.db.scalars(query))

    @staticmethod
    def _validate_ranges(filters: EventFilters) -> None:
        if None not in (filters.min_price, filters.max_price) and filters.min_price > filters.max_price:
            raise ValidationError("min_price cannot be greater than max_price")
        if None not in (filters.date_from, filters.date_to) and filters.date_from > filters.date_to:
            raise ValidationError("date_from cannot be after date_to")

    @staticmethod
    def _conditions_for(filters: EventFilters) -> list:
        conditions = []
        if filters.name:
            conditions.append(Event.name.ilike(f"%{filters.name}%"))
        if filters.venue:
            conditions.append(Event.venue.ilike(f"%{filters.venue}%"))
        if filters.category:
            conditions.append(Event.category == filters.category)
        if filters.date_from:
            conditions.append(Event.starts_at >= as_naive_utc(filters.date_from))
        if filters.date_to:
            conditions.append(Event.starts_at <= as_naive_utc(filters.date_to))
        if filters.min_price is not None:
            conditions.append(Event.price >= filters.min_price)
        if filters.max_price is not None:
            conditions.append(Event.price <= filters.max_price)
        return conditions

    @staticmethod
    def _apply(event: Event, data: EventInput) -> None:
        for field, value in data.model_dump().items():
            setattr(event, field, value)
        event.starts_at = as_naive_utc(data.starts_at)

    def _ensure_code_is_free(self, code: str) -> None:
        if self.db.scalar(select(Event).where(Event.code == code)):
            raise ConflictError(f"Event code '{code}' is already in use")
