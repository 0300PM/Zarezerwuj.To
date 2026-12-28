import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_roles
from app.core.exceptions import NotFoundError
from app.db.session import get_db
from app.models.salon import SalonEmployee
from app.models.service import Service, ServiceBarber, ServiceCategory
from app.models.user import User, UserRole
from app.schemas.common import Message
from app.schemas.salon import ServiceCreate, ServiceOut, ServiceUpdate
from app.services.salon_service import SalonService

router = APIRouter(prefix="/services", tags=["services"])


def _to_out(s: Service) -> ServiceOut:
    out = ServiceOut.model_validate(s)
    out.employee_ids = [sb.employee_id for sb in s.barbers]
    return out


async def _owned_service(db: AsyncSession, service_id: uuid.UUID, user: User) -> Service:
    s = (
        await db.execute(select(Service).options(selectinload(Service.barbers)).where(Service.id == service_id))
    ).scalar_one_or_none()
    if not s:
        raise NotFoundError("Usługa nie istnieje.")
    svc = SalonService(db)
    await svc.get_owned(s.salon_id, user)
    return s


@router.get("", response_model=List[ServiceOut])
async def list_services(
    salon_id: Optional[uuid.UUID] = None,
    category: Optional[ServiceCategory] = None,
    include_inactive: bool = False,
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Service).options(selectinload(Service.barbers)).order_by(Service.sort_order, Service.name)
    if salon_id:
        stmt = stmt.where(Service.salon_id == salon_id)
    if category:
        stmt = stmt.where(Service.category == category)
    if not include_inactive:
        stmt = stmt.where(Service.is_active.is_(True))
    rows = (await db.execute(stmt)).scalars().all()
    return [_to_out(s) for s in rows]


@router.get("/popular", response_model=List[ServiceOut])
async def popular_services(limit: int = 8, db: AsyncSession = Depends(get_db)):
    rows = (
        await db.execute(
            select(Service)
            .options(selectinload(Service.barbers))
            .where(Service.is_active.is_(True))
            .order_by(Service.is_popular.desc(), Service.name)
            .limit(max(1, min(limit, 30)))
        )
    ).scalars().all()
    return [_to_out(s) for s in rows]


@router.post("", response_model=ServiceOut, status_code=status.HTTP_201_CREATED)
async def create_service(
    payload: ServiceCreate,
    salon_id: Optional[uuid.UUID] = None,
    user: User = Depends(require_roles(UserRole.BARBER)),
    db: AsyncSession = Depends(get_db),
):
    svc = SalonService(db)
    if salon_id is None:
        if not user.salon_id:
            raise NotFoundError("Najpierw utwórz salon.")
        salon_id = user.salon_id
    await svc.get_owned(salon_id, user)
    data = payload.model_dump(exclude={"employee_ids"})
    s = Service(salon_id=salon_id, **data)
    db.add(s)
    await db.flush()
    for eid in payload.employee_ids:
        db.add(ServiceBarber(service_id=s.id, employee_id=eid))
    await db.commit()
    s = (
        await db.execute(select(Service).options(selectinload(Service.barbers)).where(Service.id == s.id))
    ).scalar_one()
    return _to_out(s)


@router.patch("/{service_id}", response_model=ServiceOut)
async def update_service(
    service_id: uuid.UUID,
    payload: ServiceUpdate,
    user: User = Depends(require_roles(UserRole.BARBER)),
    db: AsyncSession = Depends(get_db),
):
    s = await _owned_service(db, service_id, user)
    data = payload.model_dump(exclude_unset=True)
    employee_ids = data.pop("employee_ids", None)
    for field, value in data.items():
        setattr(s, field, value)
    if employee_ids is not None:
        for sb in list(s.barbers):
            await db.delete(sb)
        await db.flush()
        for eid in employee_ids:
            db.add(ServiceBarber(service_id=s.id, employee_id=eid))
    await db.commit()
    s = (
        await db.execute(select(Service).options(selectinload(Service.barbers)).where(Service.id == s.id))
    ).scalar_one()
    return _to_out(s)


@router.delete("/{service_id}", response_model=Message)
async def delete_service(
    service_id: uuid.UUID,
    user: User = Depends(require_roles(UserRole.BARBER)),
    db: AsyncSession = Depends(get_db),
):
    s = await _owned_service(db, service_id, user)
    s.is_active = False
    await db.commit()
    return Message(detail="Usługa dezaktywowana.")
