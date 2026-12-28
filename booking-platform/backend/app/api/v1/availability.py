import uuid
from datetime import date, datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.schemas.salon import AvailabilityResponse, NextAvailableResponse, SlotOut
from app.services.availability_service import AvailabilityService

router = APIRouter(prefix="/availability", tags=["availability"])


@router.get("/{salon_id}", response_model=AvailabilityResponse)
async def get_availability(
    salon_id: uuid.UUID,
    service_id: uuid.UUID,
    day: date = Query(..., alias="date"),
    employee_id: Optional[uuid.UUID] = None,
    db: AsyncSession = Depends(get_db),
):
    svc = AvailabilityService(db)
    slots = await svc.available_slots(salon_id, service_id, day, employee_id)
    nxt = None
    if not slots:
        nxt = await svc.next_available(salon_id, service_id, employee_id, from_day=day + timedelta(days=1), days=21)
    return AvailabilityResponse(
        date=day,
        service_id=service_id,
        employee_id=employee_id,
        slots=[SlotOut(**s) for s in slots],
        next_available=SlotOut(**nxt) if nxt else None,
    )


@router.get("/{salon_id}/next", response_model=NextAvailableResponse)
async def next_available(
    salon_id: uuid.UUID,
    service_id: uuid.UUID,
    employee_id: Optional[uuid.UUID] = None,
    days: int = Query(default=14, ge=1, le=60),
    limit: int = Query(default=5, ge=1, le=20),
    db: AsyncSession = Depends(get_db),
):
    svc = AvailabilityService(db)
    now = datetime.now(timezone.utc)
    found: list[dict] = []
    start_day = now.date()
    for offset in range(days):
        slots = await svc.available_slots(salon_id, service_id, start_day + timedelta(days=offset), employee_id, now=now)
        found.extend(slots)
        if len(found) >= limit:
            break
    found.sort(key=lambda s: s["start_at"])
    found = found[:limit]
    return NextAvailableResponse(
        date=found[0]["start_at"].date() if found else None,
        slots=[SlotOut(**s) for s in found],
    )
