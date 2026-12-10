from fastapi import APIRouter, Depends, status

from app.dependencies import get_event_service, require_admin
from app.schemas import EventCreate, EventOut
from app.services.event_service import EventService

router = APIRouter(prefix="/api/events", tags=["events"])


@router.post(
    "",
    response_model=EventOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_event(data: EventCreate, service: EventService = Depends(get_event_service)):
    return service.create(data)
