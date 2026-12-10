from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_serializer, field_validator

from app.clock import as_aware_utc
from app.models import BookingStatus, Category


class UserCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    is_admin: bool


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class EventInput(BaseModel):
    code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=200)
    venue: str = Field(min_length=1, max_length=200)
    category: Category
    starts_at: datetime
    price: float = Field(ge=0)
    seats_available: int = Field(ge=0)


class EventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    venue: str
    category: Category
    starts_at: datetime
    price: float
    seats_available: int

    @field_serializer("starts_at")
    def _serialize_starts_at(self, value: datetime) -> datetime:
        return as_aware_utc(value)


class EventFilters(BaseModel):
    name: str | None = None
    venue: str | None = None
    category: Category | None = None
    date_from: datetime | None = None
    date_to: datetime | None = None
    min_price: float | None = Field(default=None, ge=0)
    max_price: float | None = Field(default=None, ge=0)


def _require_positive_whole_number(value, label: str) -> int:
    """Reject floats, strings and booleans instead of silently coercing them."""
    if isinstance(value, bool) or not isinstance(value, int) or value < 1:
        raise ValueError(f"{label} must be a whole number of at least 1")
    return value


class BookingRequest(BaseModel):
    tickets: int

    @field_validator("tickets", mode="before")
    @classmethod
    def _validate_tickets(cls, value):
        return _require_positive_whole_number(value, "Tickets")


class AddSeatsRequest(BaseModel):
    seats: int

    @field_validator("seats", mode="before")
    @classmethod
    def _validate_seats(cls, value):
        return _require_positive_whole_number(value, "Seats")


class BookingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    tickets: int
    total_price: float
    status: BookingStatus
    booked_at: datetime
    event: EventOut

    @field_serializer("booked_at")
    def _serialize_booked_at(self, value: datetime) -> datetime:
        return as_aware_utc(value)
