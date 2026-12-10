from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.clock import as_naive_utc
from app.errors import ConflictError, NotFoundError, PermissionDeniedError, ValidationError
from app.models import Booking, BookingStatus, User
from app.services.event_service import EventService


class BookingService:
    def __init__(self, db: Session, events: EventService):
        self.db = db
        self.events = events

    def book(self, user: User, event_id: int, tickets: int, now: datetime) -> Booking:
        event = self.events.get(event_id)
        if event.has_started(now):
            raise ValidationError("This event has already started")
        if event.seats_available == 0:
            raise ValidationError("This event is sold out")
        if tickets > event.seats_available:
            raise ValidationError(f"Only {event.seats_available} seats are available")

        if not self.events.reserve_seats(event, tickets):
            self.db.rollback()
            raise ConflictError("Those seats were just taken, please try again")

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
        if booking.event.has_started(now):
            raise ValidationError("Bookings cannot be cancelled after the event has started")

        booking.status = BookingStatus.CANCELLED
        self.events.release_seats(booking.event, booking.tickets)
        self.db.commit()
        self.db.refresh(booking.event)
        return booking
