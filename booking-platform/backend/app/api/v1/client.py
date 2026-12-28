"""Moduł klienta: ulubione, lista oczekujących, kod rabatowy, lojalność."""
import uuid
from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.core.exceptions import NotFoundError, ValidationError
from app.db.session import get_db
from app.models.engagement import Favorite, LoyaltyTransaction, PromoCode, WaitlistEntry
from app.models.salon import Salon
from app.models.user import User
from app.schemas.common import Message
from app.schemas.salon import LoyaltyOut
from app.services.loyalty_service import LoyaltyService

router = APIRouter(prefix="/client", tags=["client"])


class WaitlistCreatePayload(BaseModel):
    salon_id: uuid.UUID
    service_id: Optional[uuid.UUID] = None
    employee_id: Optional[uuid.UUID] = None
    client_name: Optional[str] = Field(default=None, max_length=160)
    client_email: Optional[str] = None
    client_phone: Optional[str] = None
    desired_date: date
    time_from: Optional[str] = None
    time_to: Optional[str] = None


class PromoValidatePayload(BaseModel):
    code: str = Field(min_length=2, max_length=40)


@router.get("/favorites")
async def my_favorites(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(Favorite).where(Favorite.user_id == user.id))).scalars().all()
    salons = [await db.get(Salon, f.salon_id) for f in rows]
    return [
        {
            "id": str(s.id),
            "name": s.name,
            "slug": s.slug,
            "city": s.city,
            "rating_avg": s.rating_avg,
            "cover_image_url": s.cover_image_url,
        }
        for s in salons
        if s
    ]


@router.post("/waitlist", response_model=Message)
async def join_waitlist(payload: WaitlistCreatePayload, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    salon = await db.get(Salon, payload.salon_id)
    if not salon:
        raise NotFoundError("Salon nie istnieje.")
    entry = WaitlistEntry(
        salon_id=salon.id,
        service_id=payload.service_id,
        employee_id=payload.employee_id,
        client_id=user.id,
        client_name=payload.client_name or user.full_name,
        client_email=payload.client_email or user.email,
        client_phone=payload.client_phone or user.phone,
        desired_date=payload.desired_date,
        time_from=payload.time_from,
        time_to=payload.time_to,
    )
    db.add(entry)
    await db.commit()
    return Message(detail="Dodano do listy oczekujących. Powiadomimy Cię o wolnym terminie.")


@router.get("/waitlist")
async def my_waitlist(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(WaitlistEntry).where(WaitlistEntry.client_id == user.id))).scalars().all()
    return [
        {"id": str(w.id), "salon_id": str(w.salon_id), "desired_date": w.desired_date, "status": w.status}
        for w in rows
    ]


@router.get("/loyalty", response_model=LoyaltyOut)
async def loyalty(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = LoyaltyService(db)
    acc = await svc.get_account(user.id)
    await db.commit()
    history = (
        await db.execute(
            select(LoyaltyTransaction)
            .where(LoyaltyTransaction.account_id == acc.id)
            .order_by(LoyaltyTransaction.created_at.desc())
            .limit(20)
        )
    ).scalars().all()
    return LoyaltyOut(
        points=acc.points,
        tier=acc.tier,
        visits_count=acc.visits_count,
        next_tier_points=svc.next_tier_points(acc.points),
        history=[{"points": h.points, "reason": h.reason, "created_at": h.created_at} for h in history],
    )


@router.post("/promo/validate")
async def validate_promo(payload: PromoValidatePayload, db: AsyncSession = Depends(get_db)):
    promo = (
        await db.execute(select(PromoCode).where(PromoCode.code == payload.code.upper(), PromoCode.is_active.is_(True)))
    ).scalar_one_or_none()
    if not promo:
        raise ValidationError("Kod rabatowy jest nieprawidłowy.")
    return {
        "code": promo.code,
        "discount_type": promo.discount_type,
        "discount_value": float(promo.discount_value),
        "salon_id": str(promo.salon_id) if promo.salon_id else None,
    }
