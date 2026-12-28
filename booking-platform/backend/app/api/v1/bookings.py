import uuid
from datetime import date, datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import get_current_user, get_optional_user, require_roles
from app.core.exceptions import ForbiddenError, NotFoundError, ValidationError
from app.db.session import get_db
from app.models.booking import Booking, BookingStatus
from app.models.salon import Salon, SalonEmployee
from app.models.service import Service
from app.models.user import User, UserRole
from app.schemas.common import Message
from app.schemas.salon import (
    BookingCreate,
    BookingManualCreate,
    BookingOut,
    BookingReschedule,
    BookingStats,
)
from app.services.booking_service import BookingService
from app.services.notification_service import NotificationService
from app.services.stats_service import StatsService

router = APIRouter(prefix="/bookings", tags=["bookings"])


async def _reload(db: AsyncSession, booking_id: uuid.UUID) -> Booking:
    """Ponownie wczytuje rezerwację wraz z relacją opinii (unika lazy-load w async)."""
    return (
        await db.execute(select(Booking).options(selectinload(Booking.review)).where(Booking.id == booking_id))
    ).scalar_one()


async def _enrich(db: AsyncSession, bookings: List[Booking]) -> List[BookingOut]:
    out: List[BookingOut] = []
    if not bookings:
        return out
    salon_ids = {b.salon_id for b in bookings}
    emp_ids = {b.employee_id for b in bookings}
    svc_ids = {b.service_id for b in bookings}
    salons = {s.id: s for s in (await db.execute(select(Salon).where(Salon.id.in_(salon_ids)))).scalars().all()}
    emps = {e.id: e for e in (await db.execute(select(SalonEmployee).where(SalonEmployee.id.in_(emp_ids)))).scalars().all()}
    svcs = {s.id: s for s in (await db.execute(select(Service).where(Service.id.in_(svc_ids)))).scalars().all()}
    for b in bookings:
        o = BookingOut.model_validate(b)
        s = salons.get(b.salon_id)
        e = emps.get(b.employee_id)
        sv = svcs.get(b.service_id)
        if s:
            o.salon_name = s.name
            o.salon_address = f"{s.street}, {s.city}"
            o.salon_phone = s.phone
        o.employee_name = e.full_name if e else None
        o.service_name = sv.name if sv else None
        o.review_id = b.review.id if getattr(b, "review", None) else None
        out.append(o)
    return out


@router.post("", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
async def create_booking(
    payload: BookingCreate,
    user: Optional[User] = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
):
    svc = BookingService(db)
    booking = await svc.create(
        salon_id=payload.salon_id,
        service_id=payload.service_id,
        employee_id=payload.employee_id,
        start_at=payload.start_at,
        client_name=payload.client_name,
        client_email=payload.client_email,
        client_phone=payload.client_phone,
        notes=payload.notes,
        payment_method=payload.payment_method,
        promo_code=payload.promo_code,
        client_id=user.id if user else None,
        created_by_id=user.id if user else None,
        source="online",
        send_notifications=True,
        accept_terms=payload.accept_terms,
    )
    booking = await _reload(db, booking.id)
    return (await _enrich(db, [booking]))[0]


@router.get("/my", response_model=List[BookingOut])
async def my_bookings(
    upcoming: Optional[bool] = None,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Booking).options(selectinload(Booking.review)).where(Booking.client_id == user.id).order_by(Booking.start_at.desc())
    if upcoming:
        stmt = stmt.where(Booking.start_at >= datetime.now(timezone.utc), Booking.status.in_((BookingStatus.PENDING, BookingStatus.CONFIRMED)))
    rows = (await db.execute(stmt)).scalars().all()
    return await _enrich(db, rows)


@router.get("/salon/{salon_id}", response_model=List[BookingOut])
async def salon_bookings(
    salon_id: uuid.UUID,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    status_filter: Optional[BookingStatus] = Query(default=None, alias="status"),
    employee_id: Optional[uuid.UUID] = None,
    q: Optional[str] = None,
    limit: int = Query(default=200, ge=1, le=500),
    user: User = Depends(require_roles(UserRole.BARBER)),
    db: AsyncSession = Depends(get_db),
):
    salon = await db.get(Salon, salon_id)
    if not salon:
        raise NotFoundError("Salon nie istnieje.")
    if user.role != UserRole.ADMIN and salon.owner_id != user.id:
        raise ForbiddenError("Brak uprawnień.")
    stmt = select(Booking).options(selectinload(Booking.review)).where(Booking.salon_id == salon_id).order_by(Booking.start_at)
    if date_from:
        stmt = stmt.where(Booking.start_at >= datetime.combine(date_from, datetime.min.time(), tzinfo=timezone.utc))
    if date_to:
        stmt = stmt.where(Booking.start_at < datetime.combine(date_to + timedelta(days=1), datetime.min.time(), tzinfo=timezone.utc))
    if status_filter:
        stmt = stmt.where(Booking.status == status_filter)
    if employee_id:
        stmt = stmt.where(Booking.employee_id == employee_id)
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(func.lower(Booking.client_name).like(like))
    rows = (await db.execute(stmt.limit(limit))).scalars().all()
    return await _enrich(db, rows)


@router.post("/manual", response_model=BookingOut, status_code=201)
async def manual_booking(
    payload: BookingManualCreate,
    user: User = Depends(require_roles(UserRole.BARBER)),
    db: AsyncSession = Depends(get_db),
):
    salon = await db.get(Salon, payload.salon_id)
    if not salon:
        raise NotFoundError("Salon nie istnieje.")
    if user.role != UserRole.ADMIN and salon.owner_id != user.id:
        raise ForbiddenError("Brak uprawnień.")
    svc = BookingService(db)
    booking = await svc.create(
        salon_id=payload.salon_id,
        service_id=payload.service_id,
        employee_id=payload.employee_id,
        start_at=payload.start_at,
        client_name=payload.client_name,
        client_email=payload.client_email,
        client_phone=payload.client_phone,
        notes=payload.notes,
        payment_method=payload.payment_method,
        promo_code=payload.promo_code,
        created_by_id=user.id,
        status=BookingStatus(payload.status),
        source="manual",
        send_notifications=payload.send_notifications,
        accept_terms=True,
    )
    return (await _enrich(db, [booking]))[0]


@router.get("/{booking_id}", response_model=BookingOut)
async def booking_detail(booking_id: uuid.UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    booking = (
        await db.execute(select(Booking).options(selectinload(Booking.review)).where(Booking.id == booking_id))
    ).scalar_one_or_none()
    if not booking:
        raise NotFoundError("Rezerwacja nie istnieje.")
    salon = await db.get(Salon, booking.salon_id)
    if user.role != UserRole.ADMIN and booking.client_id != user.id and (not salon or salon.owner_id != user.id):
        raise ForbiddenError("Brak uprawnień.")
    return (await _enrich(db, [booking]))[0]


@router.post("/{booking_id}/cancel", response_model=BookingOut)
async def cancel_booking(
    booking_id: uuid.UUID,
    reason: Optional[str] = None,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    svc = BookingService(db)
    booking = await svc.cancel(booking_id, user, reason)
    booking = await _reload(db, booking.id)
    return (await _enrich(db, [booking]))[0]


@router.post("/{booking_id}/reschedule", response_model=BookingOut)
async def reschedule_booking(
    booking_id: uuid.UUID,
    payload: BookingReschedule,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    svc = BookingService(db)
    booking = await svc.reschedule(booking_id, payload.start_at, user, payload.employee_id)
    booking = await _reload(db, booking.id)
    return (await _enrich(db, [booking]))[0]


@router.post("/{booking_id}/confirm", response_model=BookingOut)
async def confirm_booking(booking_id: uuid.UUID, user: User = Depends(require_roles(UserRole.BARBER)), db: AsyncSession = Depends(get_db)):
    svc = BookingService(db)
    booking = await svc.confirm(booking_id, user)
    booking = await _reload(db, booking.id)
    return (await _enrich(db, [booking]))[0]


@router.post("/{booking_id}/reject", response_model=BookingOut)
async def reject_booking(
    booking_id: uuid.UUID,
    reason: Optional[str] = None,
    user: User = Depends(require_roles(UserRole.BARBER)),
    db: AsyncSession = Depends(get_db),
):
    svc = BookingService(db)
    booking = await svc.reject(booking_id, user, reason)
    booking = await _reload(db, booking.id)
    return (await _enrich(db, [booking]))[0]


@router.patch("/{booking_id}/status", response_model=BookingOut)
async def change_status(
    booking_id: uuid.UUID,
    payload: dict,
    user: User = Depends(require_roles(UserRole.BARBER)),
    db: AsyncSession = Depends(get_db),
):
    try:
        st = BookingStatus(payload.get("status"))
    except Exception:
        raise ValidationError("Nieprawidłowy status.")
    svc = BookingService(db)
    booking = await svc.set_status(booking_id, st, user)
    booking = await _reload(db, booking.id)
    return (await _enrich(db, [booking]))[0]


@router.get("/salon/{salon_id}/stats", response_model=BookingStats)
async def salon_stats(salon_id: uuid.UUID, user: User = Depends(require_roles(UserRole.BARBER)), db: AsyncSession = Depends(get_db)):
    salon = await db.get(Salon, salon_id)
    if not salon:
        raise NotFoundError("Salon nie istnieje.")
    if user.role != UserRole.ADMIN and salon.owner_id != user.id:
        raise ForbiddenError("Brak uprawnień.")
    svc = StatsService(db)
    return await svc.salon_stats(salon_id)


@router.post("/reminders/run", response_model=Message)
async def run_reminders(user: User = Depends(require_roles(UserRole.ADMIN)), db: AsyncSession = Depends(get_db)):
    """Wysyła przypomnienia o wizytach w ciągu najbliższych 24 h (do wywołania z crona)."""
    now = datetime.now(timezone.utc)
    rows = (
        await db.execute(
            select(Booking).where(
                Booking.start_at >= now,
                Booking.start_at <= now + timedelta(hours=24),
                Booking.status.in_((BookingStatus.PENDING, BookingStatus.CONFIRMED)),
                Booking.reminder_sent_at.is_(None),
            )
        )
    ).scalars().all()
    notify = NotificationService(db)
    for b in rows:
        salon = await db.get(Salon, b.salon_id)
        await notify.booking_reminder(b, salon.name if salon else "", b.start_at.strftime("%d.%m.%Y %H:%M"))
        b.reminder_sent_at = now
    await db.commit()
    return Message(detail=f"Wysłano {len(rows)} przypomnień.")
