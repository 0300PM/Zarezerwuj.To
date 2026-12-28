import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_roles
from app.db.session import get_db
from app.models.engagement import PromoCode
from app.models.user import User, UserRole
from app.schemas.salon import PromoCodeCreate, PromoCodeOut

router = APIRouter(prefix="/promo-codes", tags=["promo-codes"])


@router.get("", response_model=List[PromoCodeOut])
async def list_promos(user: User = Depends(require_roles(UserRole.BARBER, UserRole.ADMIN)), db: AsyncSession = Depends(get_db)):
    stmt = select(PromoCode)
    if user.role != UserRole.ADMIN:
        stmt = stmt.where(PromoCode.salon_id == user.salon_id)
    rows = (await db.execute(stmt)).scalars().all()
    return [PromoCodeOut.model_validate(p) for p in rows]


@router.post("", response_model=PromoCodeOut, status_code=201)
async def create_promo(payload: PromoCodeCreate, user: User = Depends(require_roles(UserRole.BARBER, UserRole.ADMIN)), db: AsyncSession = Depends(get_db)):
    salon_id = payload.salon_id or (user.salon_id if user.role != UserRole.ADMIN else None)
    code = payload.code.upper()
    exists = (await db.execute(select(PromoCode).where(PromoCode.code == code))).scalar_one_or_none()
    if exists:
        from app.core.exceptions import ConflictError

        raise ConflictError("Kod rabatowy już istnieje.")
    promo = PromoCode(
        code=code,
        salon_id=salon_id,
        discount_type=payload.discount_type,
        discount_value=payload.discount_value,
        valid_from=payload.valid_from,
        valid_until=payload.valid_until,
        max_uses=payload.max_uses,
    )
    db.add(promo)
    await db.commit()
    await db.refresh(promo)
    return PromoCodeOut.model_validate(promo)


@router.delete("/{promo_id}")
async def delete_promo(promo_id: uuid.UUID, user: User = Depends(require_roles(UserRole.BARBER, UserRole.ADMIN)), db: AsyncSession = Depends(get_db)):
    p = await db.get(PromoCode, promo_id)
    if p:
        p.is_active = False
        await db.commit()
    return {"detail": "deactivated"}
