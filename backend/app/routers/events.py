from collections.abc import Callable
from datetime import datetime

from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, status

from app.dependencies import get_clock, get_current_user, get_event_service, require_admin
from app.schemas import AddSeatsRequest, EventFilters, EventInput, EventOut
from app.services.event_service import EventService

router = APIRouter(prefix="/api/events", tags=["events"])


@router.get("", response_model=list[EventOut], dependencies=[Depends(get_current_user)])
def list_upcoming_events(
    service: EventService = Depends(get_event_service),
    clock: Callable[[], datetime] = Depends(get_clock),
):
    return service.list_upcoming(clock())


@router.get("/search", response_model=list[EventOut], dependencies=[Depends(get_current_user)])
def search_events(
    filters: Annotated[EventFilters, Query()],
    service: EventService = Depends(get_event_service),
    clock: Callable[[], datetime] = Depends(get_clock),
):
    return service.search(filters, clock())


@router.post(
    "",
    response_model=EventOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_event(data: EventInput, service: EventService = Depends(get_event_service)):
    return service.create(data)


@router.put("/{event_id}", response_model=EventOut, dependencies=[Depends(require_admin)])
def update_event(
    event_id: int, data: EventInput, service: EventService = Depends(get_event_service)
):
    return service.update(event_id, data)


@router.delete(
    "/{event_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_admin)]
)
def delete_event(event_id: int, service: EventService = Depends(get_event_service)):
    service.delete(event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{event_id}/add-seats", response_model=EventOut, dependencies=[Depends(require_admin)]
)
def add_seats(
    event_id: int, data: AddSeatsRequest, service: EventService = Depends(get_event_service)
):
    return service.add_seats(event_id, data.seats)
