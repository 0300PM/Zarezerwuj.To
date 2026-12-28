import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_roles
from app.core.exceptions import NotFoundError
from app.db.session import get_db
from app.models.booking import Booking, BookingStatus
from app.models.notification import EmailLog
from app.models.review import Review, ReviewReport, ReviewStatus
from app.models.salon import Salon, VerificationStatus
from app.models.user import User, UserRole
from app.schemas.common import Message
from app.schemas.salon import ReviewOut, SalonOut
from app.services.salon_service import SalonService

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_roles(UserRole.ADMIN))])


@router.get("/stats")
async def platform_stats(db: AsyncSession = Depends(get_db)):
    now = datetime.now(timezone.utc)
    users_count = (await db.execute(select(func.count()).select_from(User))).scalar_one()
    salons_count = (await db.execute(select(func.count()).select_from(Salon))).scalar_one()
    bookings_count = (await db.execute(select(func.count()).select_from(Booking))).scalar_one()
    revenue = (
        await db.execute(select(func.coalesce(func.sum(Booking.price), 0)).where(Booking.status == BookingStatus.COMPLETED))
    ).scalar_one()
    blocked = (await db.execute(select(func.count()).select_from(User).where(User.is_blocked.is_(True)))).scalar_one()
    pending_verification = (
        await db.execute(select(func.count()).select_from(Salon).where(Salon.verification_status == VerificationStatus.PENDING))
    ).scalar_one()
    reported_reviews = (
        await db.execute(select(func.count()).select_from(ReviewReport).where(ReviewReport.is_resolved.is_(False)))
    ).scalar_one()
    by_role = {
        role.value: (await db.execute(select(func.count()).select_from(User).where(User.role == role))).scalar_one()
        for role in UserRole
    }
    by_status = {
        st.value: (await db.execute(select(func.count()).select_from(Booking).where(Booking.status == st))).scalar_one()
        for st in BookingStatus
    }
    return {
        "users": users_count,
        "salons": salons_count,
        "bookings": bookings_count,
        "revenue": float(revenue or 0),
        "blocked_users": blocked,
        "pending_verification": pending_verification,
        "reported_reviews": reported_reviews,
        "by_role": by_role,
        "by_status": by_status,
    }


@router.get("/users")
async def list_users(
    q: Optional[str] = None,
    role: Optional[UserRole] = None,
    blocked: Optional[bool] = None,
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(User).order_by(User.created_at.desc())
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(func.lower(User.email).like(like) | func.lower(User.full_name).like(like))
    if role:
        stmt = stmt.where(User.role == role)
    if blocked is not None:
        stmt = stmt.where(User.is_blocked == blocked)
    total = (await db.execute(select(func.count()).select_from(stmt.subquery()))).scalar_one()
    rows = (await db.execute(stmt.offset((page - 1) * size).limit(size))).scalars().all()
    return {
        "items": [
            {
                "id": str(u.id),
                "email": u.email,
                "full_name": u.full_name,
                "role": u.role.value,
                "is_blocked": u.is_blocked,
                "is_active": u.is_active,
                "created_at": u.created_at,
            }
            for u in rows
        ],
        "total": total,
        "page": page,
        "size": size,
    }


@router.post("/users/{user_id}/block", response_model=Message)
async def block_user(user_id: uuid.UUID, reason: Optional[str] = None, db: AsyncSession = Depends(get_db)):
    u = await db.get(User, user_id)
    if not u:
        raise NotFoundError("Użytkownik nie istnieje.")
    u.is_blocked = True
    u.block_reason = reason
    await db.commit()
    return Message(detail="Użytkownik zablokowany.")


@router.post("/users/{user_id}/unblock", response_model=Message)
async def unblock_user(user_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    u = await db.get(User, user_id)
    if not u:
        raise NotFoundError("Użytkownik nie istnieje.")
    u.is_blocked = False
    u.block_reason = None
    await db.commit()
    return Message(detail="Użytkownik odblokowany.")


@router.get("/salons")
async def list_salons(
    verification: Optional[VerificationStatus] = None,
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Salon).order_by(Salon.created_at.desc())
    if verification:
        stmt = stmt.where(Salon.verification_status == verification)
    total = (await db.execute(select(func.count()).select_from(stmt.subquery()))).scalar_one()
    rows = (await db.execute(stmt.offset((page - 1) * size).limit(size))).scalars().all()
    return {"items": [SalonOut.model_validate(s).model_dump(mode="json") for s in rows], "total": total, "page": page, "size": size}


@router.post("/salons/{salon_id}/verify", response_model=SalonOut)
async def verify_salon(salon_id: uuid.UUID, verified: bool = True, db: AsyncSession = Depends(get_db)):
    s = await db.get(Salon, salon_id)
    if not s:
        raise NotFoundError("Salon nie istnieje.")
    s.is_verified = verified
    s.verification_status = VerificationStatus.VERIFIED if verified else VerificationStatus.REJECTED
    await db.commit()
    await db.refresh(s)
    return SalonOut.model_validate(s)


@router.post("/salons/{salon_id}/promote", response_model=SalonOut)
async def promote_salon(salon_id: uuid.UUID, promoted: bool = True, db: AsyncSession = Depends(get_db)):
    s = await db.get(Salon, salon_id)
    if not s:
        raise NotFoundError("Salon nie istnieje.")
    s.is_promoted = promoted
    await db.commit()
    await db.refresh(s)
    return SalonOut.model_validate(s)


@router.get("/reviews")
async def admin_reviews(status_filter: Optional[ReviewStatus] = Query(default=None, alias="status"), db: AsyncSession = Depends(get_db)):
    stmt = select(Review).order_by(Review.created_at.desc()).limit(200)
    if status_filter:
        stmt = stmt.where(Review.status == status_filter)
    rows = (await db.execute(stmt)).scalars().all()
    return [ReviewOut.model_validate(r).model_dump(mode="json") for r in rows]


@router.post("/reviews/{review_id}/status", response_model=Message)
async def set_review_status(review_id: uuid.UUID, status_value: ReviewStatus, db: AsyncSession = Depends(get_db)):
    r = await db.get(Review, review_id)
    if not r:
        raise NotFoundError("Opinia nie istnieje.")
    r.status = status_value
    await db.commit()
    svc = SalonService(db)
    await svc.recompute_rating(r.salon_id)
    await db.commit()
    return Message(detail="Status opinii zaktualizowany.")


@router.get("/email-logs")
async def email_logs(limit: int = Query(50, ge=1, le=200), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(EmailLog).order_by(EmailLog.created_at.desc()).limit(limit))).scalars().all()
    return [
        {"id": str(r.id), "recipient": r.recipient, "subject": r.subject, "channel": r.channel, "status": r.status, "created_at": r.created_at}
        for r in rows
    ]


@router.get("/bookings")
async def admin_bookings(limit: int = Query(100, ge=1, le=500), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(Booking).order_by(Booking.created_at.desc()).limit(limit))).scalars().all()
    return [
        {
            "id": str(b.id),
            "salon_id": str(b.salon_id),
            "client_name": b.client_name,
            "start_at": b.start_at,
            "status": b.status.value,
            "price": float(b.price),
        }
        for b in rows
    ]
