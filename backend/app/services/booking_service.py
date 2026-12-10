from datetime import datetime

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.clock import as_naive_utc
from app.errors import NotFoundError, PermissionDeniedError, ValidationError
from app.models import Booking, BookingStatus, Event, User
from app.services.event_service import EventService


class BookingService:
    def __init__(self, db: Session, events: EventService):
        self.db = db
        self.events = events

    def book(self, user: User, event_id: int, tickets: int, now: datetime) -> Booking:
        event = self.events.get(event_id)
        if event.starts_at <= as_naive_utc(now):
            raise ValidationError("This event has already started")
        if event.seats_available == 0:
            raise ValidationError("This event is sold out")
        if tickets > event.seats_available:
            raise ValidationError(f"Only {event.seats_available} seats are available")

        # Conditional update guards against two requests taking the same seats.
        reserved = self.db.execute(
            update(Event)
            .where(Event.id == event.id, Event.seats_available >= tickets)
            .values(seats_available=Event.seats_available - tickets)
        ).rowcount
        if reserved == 0:
            self.db.rollback()
            raise ValidationError("Not enough seats are available")

        booking = Booking(
            user_id=user.id,
            event_id=event.id,
            tickets=tickets,
            total_price=round(event.price * tickets, 2),
            booked_at=as_naive_utc(now),
        )
        self.db.add(booking)
        self.db.commit()
        self.db.refresh(event)
        return booking

    def list_for_user(self, user: User) -> list[Booking]:
        query = (
            select(Booking)
            .where(Booking.user_id == user.id)
            .order_by(Booking.booked_at.desc(), Booking.id.desc())
        )
        return list(self.db.scalars(query))

    def cancel(self, user: User, booking_id: int, now: datetime) -> Booking:
        booking = self.db.get(Booking, booking_id)
        if booking is None:
            raise NotFoundError("Booking not found")
        if booking.user_id != user.id:
            raise PermissionDeniedError("You can only cancel your own bookings")
        if booking.status == BookingStatus.CANCELLED:
            raise ValidationError("This booking is already cancelled")
        if booking.event.starts_at <= as_naive_utc(now):
            raise ValidationError("Bookings cannot be cancelled after the event has started")

        booking.status = BookingStatus.CANCELLED
        booking.event.seats_available += booking.tickets
        self.db.commit()
        return booking
