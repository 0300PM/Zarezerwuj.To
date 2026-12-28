import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, require_roles
from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError, ValidationError
from app.db.session import get_db
from app.models.booking import Booking, BookingStatus
from app.models.review import Review, ReviewReport, ReviewStatus
from app.models.salon import Salon
from app.models.service import Service
from app.models.user import User, UserRole
from app.schemas.common import Message
from app.schemas.salon import ReviewCreate, ReviewOut, ReviewReportCreate
from app.services.salon_service import SalonService

router = APIRouter(prefix="/reviews", tags=["reviews"])


@router.get("", response_model=List[ReviewOut])
async def list_reviews(
    salon_id: Optional[uuid.UUID] = None,
    employee_id: Optional[uuid.UUID] = None,
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Review).where(Review.status == ReviewStatus.PUBLISHED).order_by(Review.created_at.desc())
    if salon_id:
        stmt = stmt.where(Review.salon_id == salon_id)
    if employee_id:
        stmt = stmt.where(Review.employee_id == employee_id)
    rows = (await db.execute(stmt.offset(offset).limit(limit))).scalars().all()
    out: List[ReviewOut] = []
    for r in rows:
        o = ReviewOut.model_validate(r)
        client = await db.get(User, r.client_id)
        o.client_name = client.full_name if client else None
        booking = await db.get(Booking, r.booking_id)
        if booking:
            svc = await db.get(Service, booking.service_id)
            o.service_name = svc.name if svc else None
        out.append(o)
    return out


@router.post("", response_model=ReviewOut, status_code=status.HTTP_201_CREATED)
async def create_review(payload: ReviewCreate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    booking = await db.get(Booking, payload.booking_id)
    if not booking:
        raise NotFoundError("Rezerwacja nie istnieje.")
    if booking.client_id != user.id and user.role != UserRole.ADMIN:
        raise ForbiddenError("Możesz ocenić tylko własną wizytę.")
    if booking.status not in (BookingStatus.COMPLETED, BookingStatus.CONFIRMED):
        raise ValidationError("Opinię można wystawić po zakończonej wizycie.")
    exists = (await db.execute(select(Review).where(Review.booking_id == booking.id))).scalar_one_or_none()
    if exists:
        raise ConflictError("Opinia dla tej wizyty już istnieje.")

    review = Review(
        booking_id=booking.id,
        salon_id=booking.salon_id,
        employee_id=booking.employee_id,
        client_id=user.id,
        rating=payload.rating,
        comment=payload.comment,
    )
    db.add(review)
    await db.flush()
    svc = SalonService(db)
    await svc.recompute_rating(booking.salon_id)
    if booking.employee_id:
        await svc.recompute_employee_rating(booking.employee_id)
    await db.commit()
    await db.refresh(review)
    o = ReviewOut.model_validate(review)
    o.client_name = user.full_name
    return o


@router.post("/{review_id}/report", response_model=Message)
async def report_review(
    review_id: uuid.UUID,
    payload: ReviewReportCreate,
    user: Optional[User] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    review = await db.get(Review, review_id)
    if not review:
        raise NotFoundError("Opinia nie istnieje.")
    db.add(ReviewReport(review_id=review_id, reporter_id=user.id if user else None, reason=payload.reason))
    review.status = ReviewStatus.FLAGGED
    await db.commit()
    return Message(detail="Zgłoszenie zostało przekazane do moderacji.")


@router.delete("/{review_id}", response_model=Message)
async def delete_review(review_id: uuid.UUID, user: User = Depends(require_roles(UserRole.ADMIN)), db: AsyncSession = Depends(get_db)):
    review = await db.get(Review, review_id)
    if not review:
        raise NotFoundError("Opinia nie istnieje.")
    await db.delete(review)
    await db.commit()
    return Message(detail="Opinia usunięta.")
