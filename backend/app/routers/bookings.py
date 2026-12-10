from collections.abc import Callable
from datetime import datetime

from fastapi import APIRouter, Depends, status

from app.dependencies import get_booking_service, get_clock, get_current_user
from app.models import User
from app.schemas import BookingOut, BookingRequest
from app.services.booking_service import BookingService

router = APIRouter(prefix="/api", tags=["bookings"])


@router.post(
    "/events/{event_id}/book", response_model=BookingOut, status_code=status.HTTP_201_CREATED
)
def book_tickets(
    event_id: int,
    data: BookingRequest,
    user: User = Depends(get_current_user),
    service: BookingService = Depends(get_booking_service),
    clock: Callable[[], datetime] = Depends(get_clock),
):
    return service.book(user, event_id, data.tickets, clock())


@router.get("/bookings/me", response_model=list[BookingOut])
def my_bookings(
    user: User = Depends(get_current_user),
    service: BookingService = Depends(get_booking_service),
):
    return service.list_for_user(user)


@router.post("/bookings/{booking_id}/cancel", response_model=BookingOut)
def cancel_booking(
    booking_id: int,
    user: User = Depends(get_current_user),
    service: BookingService = Depends(get_booking_service),
    clock: Callable[[], datetime] = Depends(get_clock),
):
    return service.cancel(user, booking_id, clock())
