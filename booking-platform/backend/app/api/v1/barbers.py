import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import get_optional_user, require_roles
from app.core.exceptions import ForbiddenError, NotFoundError
from app.db.session import get_db
from app.models.salon import Salon, SalonEmployee
from app.models.user import User, UserRole
from app.schemas.common import Message
from app.schemas.salon import (
    EmployeeCreate,
    EmployeeOut,
    EmployeeUpdate,
    TimeBlockCreate,
    TimeBlockOut,
    TimeOffCreate,
    TimeOffOut,
    WorkingHourIn,
    WorkingHourOut,
)
from app.services.salon_service import SalonService

router = APIRouter(prefix="/barbers", tags=["barbers"])


async def _owned_employee(db: AsyncSession, employee_id: uuid.UUID, user: User) -> SalonEmployee:
    emp = await db.get(SalonEmployee, employee_id)
    if not emp:
        raise NotFoundError("Pracownik nie istnieje.")
    salon = await db.get(Salon, emp.salon_id)
    if user.role != UserRole.ADMIN and (not salon or salon.owner_id != user.id):
        raise ForbiddenError("Brak uprawnień do tego pracownika.")
    return emp


@router.get("", response_model=List[EmployeeOut])
async def list_barbers(salon_id: Optional[uuid.UUID] = None, db: AsyncSession = Depends(get_db)):
    stmt = (
        select(SalonEmployee)
        .options(selectinload(SalonEmployee.working_hours))
        .where(SalonEmployee.is_active.is_(True))
        .order_by(SalonEmployee.rating_avg.desc())
    )
    if salon_id:
        stmt = stmt.where(SalonEmployee.salon_id == salon_id)
    rows = (await db.execute(stmt)).scalars().all()
    return [EmployeeOut.model_validate(e) for e in rows]


@router.get("/top", response_model=List[EmployeeOut])
async def top_barbers(limit: int = 6, db: AsyncSession = Depends(get_db)):
    rows = (
        await db.execute(
            select(SalonEmployee)
            .options(selectinload(SalonEmployee.working_hours))
            .where(SalonEmployee.is_active.is_(True))
            .order_by(SalonEmployee.rating_avg.desc(), SalonEmployee.rating_count.desc())
            .limit(max(1, min(limit, 20)))
        )
    ).scalars().all()
    return [EmployeeOut.model_validate(e) for e in rows]


@router.get("/{employee_id}", response_model=EmployeeOut)
async def get_barber(employee_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    emp = (
        await db.execute(
            select(SalonEmployee).options(selectinload(SalonEmployee.working_hours)).where(SalonEmployee.id == employee_id)
        )
    ).scalar_one_or_none()
    if not emp:
        raise NotFoundError("Pracownik nie istnieje.")
    return EmployeeOut.model_validate(emp)


@router.post("", response_model=EmployeeOut, status_code=status.HTTP_201_CREATED)
async def create_barber(
    payload: EmployeeCreate,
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
    emp = SalonEmployee(salon_id=salon_id, **payload.model_dump())
    db.add(emp)
    await db.commit()
    await db.refresh(emp, attribute_names=["working_hours"])
    return EmployeeOut.model_validate(emp)


@router.patch("/{employee_id}", response_model=EmployeeOut)
async def update_barber(
    employee_id: uuid.UUID,
    payload: EmployeeUpdate,
    user: User = Depends(require_roles(UserRole.BARBER)),
    db: AsyncSession = Depends(get_db),
):
    emp = await _owned_employee(db, employee_id, user)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(emp, field, value)
    await db.commit()
    await db.refresh(emp, attribute_names=["working_hours"])
    return EmployeeOut.model_validate(emp)


@router.delete("/{employee_id}", response_model=Message)
async def deactivate_barber(
    employee_id: uuid.UUID,
    user: User = Depends(require_roles(UserRole.BARBER)),
    db: AsyncSession = Depends(get_db),
):
    emp = await _owned_employee(db, employee_id, user)
    emp.is_active = False
    await db.commit()
    return Message(detail="Pracownik został dezaktywowany.")


@router.put("/{employee_id}/working-hours", response_model=List[WorkingHourOut])
async def set_working_hours(
    employee_id: uuid.UUID,
    hours: List[WorkingHourIn],
    user: User = Depends(require_roles(UserRole.BARBER)),
    db: AsyncSession = Depends(get_db),
):
    from app.models.schedule import WorkingHours

    emp = await _owned_employee(db, employee_id, user)
    existing = (await db.execute(select(WorkingHours).where(WorkingHours.employee_id == emp.id))).scalars().all()
    for row in existing:
        await db.delete(row)
    await db.flush()
    created = []
    for h in hours:
        row = WorkingHours(employee_id=emp.id, **h.model_dump())
        db.add(row)
        created.append(row)
    await db.commit()
    for row in created:
        await db.refresh(row)
    return [WorkingHourOut.model_validate(r) for r in created]


@router.get("/{employee_id}/time-off", response_model=List[TimeOffOut])
async def list_time_off(employee_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    from app.models.schedule import TimeOff

    rows = (await db.execute(select(TimeOff).where(TimeOff.employee_id == employee_id))).scalars().all()
    return [TimeOffOut.model_validate(r) for r in rows]


@router.post("/{employee_id}/time-off", response_model=TimeOffOut, status_code=201)
async def add_time_off(
    employee_id: uuid.UUID,
    payload: TimeOffCreate,
    user: User = Depends(require_roles(UserRole.BARBER)),
    db: AsyncSession = Depends(get_db),
):
    from app.models.schedule import TimeOff

    emp = await _owned_employee(db, employee_id, user)
    row = TimeOff(employee_id=emp.id, **payload.model_dump())
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return TimeOffOut.model_validate(row)


@router.delete("/{employee_id}/time-off/{time_off_id}", response_model=Message)
async def delete_time_off(
    employee_id: uuid.UUID,
    time_off_id: uuid.UUID,
    user: User = Depends(require_roles(UserRole.BARBER)),
    db: AsyncSession = Depends(get_db),
):
    from app.models.schedule import TimeOff

    await _owned_employee(db, employee_id, user)
    row = await db.get(TimeOff, time_off_id)
    if row:
        await db.delete(row)
        await db.commit()
    return Message(detail="Usunięto.")


@router.get("/{employee_id}/blocks", response_model=List[TimeBlockOut])
async def list_blocks(employee_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    from app.models.schedule import TimeBlock

    rows = (
        await db.execute(select(TimeBlock).where(TimeBlock.employee_id == employee_id).order_by(TimeBlock.start_at))
    ).scalars().all()
    return [TimeBlockOut.model_validate(r) for r in rows]


@router.post("/{employee_id}/blocks", response_model=TimeBlockOut, status_code=201)
async def add_block(
    employee_id: uuid.UUID,
    payload: TimeBlockCreate,
    user: User = Depends(require_roles(UserRole.BARBER)),
    db: AsyncSession = Depends(get_db),
):
    from app.models.schedule import TimeBlock

    emp = await _owned_employee(db, employee_id, user)
    row = TimeBlock(employee_id=emp.id, **payload.model_dump(), created_by=user.id)
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return TimeBlockOut.model_validate(row)


@router.delete("/{employee_id}/blocks/{block_id}", response_model=Message)
async def delete_block(
    employee_id: uuid.UUID,
    block_id: uuid.UUID,
    user: User = Depends(require_roles(UserRole.BARBER)),
    db: AsyncSession = Depends(get_db),
):
    from app.models.schedule import TimeBlock

    await _owned_employee(db, employee_id, user)
    row = await db.get(TimeBlock, block_id)
    if row:
        await db.delete(row)
        await db.commit()
    return Message(detail="Blokada usunięta.")
