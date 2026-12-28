import uuid
from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, get_optional_user, require_roles
from app.core.exceptions import NotFoundError
from app.db.session import get_db
from app.models.engagement import Favorite
from app.models.engagement import GalleryImage
from app.models.salon import Salon, SalonType
from app.models.service import ServiceCategory
from app.models.user import User, UserRole
from app.schemas.common import Message
from app.schemas.salon import (
    EmployeeBrief,
    GalleryImageCreate,
    GalleryImageOut,
    SalonCard,
    SalonCreate,
    SalonDetail,
    SalonOut,
    SalonUpdate,
    SearchResponse,
    ServiceBrief,
)
from app.services.salon_service import SalonService

router = APIRouter(prefix="/salons", tags=["salons"])


@router.get("", response_model=SearchResponse)
async def search_salons(
    query: Optional[str] = None,
    city: Optional[str] = None,
    service_category: Optional[ServiceCategory] = None,
    salon_type: Optional[SalonType] = None,
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    min_rating: Optional[float] = Query(default=None, ge=0, le=5),
    available_on: Optional[date] = None,
    available_from: Optional[date] = None,
    available_to: Optional[date] = None,
    lat: Optional[float] = Query(default=None, ge=-90, le=90),
    lng: Optional[float] = Query(default=None, ge=-180, le=180),
    max_distance_km: Optional[float] = Query(default=None, gt=0, le=200),
    sort: str = Query(default="popularity", pattern="^(popularity|rating|price_asc|price_desc|distance|soonest)$"),
    page: int = Query(default=1, ge=1),
    size: int = Query(default=12, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    svc = SalonService(db)
    items, total = await svc.search(
        query=query,
        city=city,
        service_category=service_category,
        salon_type=salon_type,
        min_price=min_price,
        max_price=max_price,
        min_rating=min_rating,
        available_on=available_on,
        available_from=available_from,
        available_to=available_to,
        lat=lat,
        lng=lng,
        max_distance_km=max_distance_km,
        sort=sort,
        page=page,
        size=size,
    )
    pages = (total + size - 1) // size if size else 0
    return SearchResponse(items=[SalonCard(**c) for c in items], total=total, page=page, size=size, pages=pages)


@router.post("", response_model=SalonOut, status_code=status.HTTP_201_CREATED)
async def create_salon(
    payload: SalonCreate,
    user: User = Depends(require_roles(UserRole.BARBER)),
    db: AsyncSession = Depends(get_db),
):
    svc = SalonService(db)
    salon = await svc.create(payload, user)
    return SalonOut.model_validate(salon)


@router.get("/mine", response_model=List[SalonOut])
async def my_salons(user: User = Depends(require_roles(UserRole.BARBER)), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(Salon).where(Salon.owner_id == user.id))).scalars().all()
    return [SalonOut.model_validate(s) for s in rows]


@router.get("/{salon_id}", response_model=SalonDetail)
async def salon_detail(
    salon_id: uuid.UUID,
    viewer: Optional[User] = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
):
    svc = SalonService(db)
    data = await svc.detail(salon_id, viewer)
    salon = data["salon"]
    payload = SalonOut.model_validate(salon, from_attributes=False) if False else None
    # Budujemy słownik ręcznie – bez dotykania relacji ORM (unikamy lazy-load w async).
    payload = {
        "id": salon.id,
        "owner_id": salon.owner_id,
        "name": salon.name,
        "slug": salon.slug,
        "description": salon.description,
        "type": salon.type,
        "phone": salon.phone,
        "email": salon.email,
        "website": salon.website,
        "street": salon.street,
        "postal_code": salon.postal_code,
        "city": salon.city,
        "voivodeship": salon.voivodeship,
        "latitude": salon.latitude,
        "longitude": salon.longitude,
        "cover_image_url": salon.cover_image_url,
        "logo_url": salon.logo_url,
        "plan": salon.plan,
        "requires_approval": salon.requires_approval,
        "online_payment_enabled": salon.online_payment_enabled,
        "deposit_required": salon.deposit_required,
        "deposit_percent": salon.deposit_percent,
        "is_active": salon.is_active,
        "is_verified": salon.is_verified,
        "verification_status": salon.verification_status,
        "is_promoted": salon.is_promoted,
        "rating_avg": salon.rating_avg,
        "rating_count": salon.rating_count,
        "bookings_count": salon.bookings_count,
        "seat_count": salon.seat_count,
        "slot_step_minutes": salon.slot_step_minutes,
        "booking_horizon_days": salon.booking_horizon_days,
        "min_lead_minutes": salon.min_lead_minutes,
        "created_at": salon.created_at,
        "employees": [EmployeeBrief.model_validate(e).model_dump() for e in data["employees"]],
        "services": [ServiceBrief.model_validate(s).model_dump() for s in data["services"]],
        "gallery": [GalleryImageOut.model_validate(g).model_dump() for g in data["gallery"]],
        "is_favorite": data["is_favorite"],
    }
    return SalonDetail.model_validate(payload)


@router.patch("/{salon_id}", response_model=SalonOut)
async def update_salon(
    salon_id: uuid.UUID,
    payload: SalonUpdate,
    user: User = Depends(require_roles(UserRole.BARBER)),
    db: AsyncSession = Depends(get_db),
):
    svc = SalonService(db)
    salon = await svc.update(salon_id, payload, user)
    return SalonOut.model_validate(salon)


@router.post("/{salon_id}/favorite", response_model=Message)
async def toggle_favorite(
    salon_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    existing = (
        await db.execute(select(Favorite).where(Favorite.user_id == user.id, Favorite.salon_id == salon_id))
    ).scalar_one_or_none()
    if existing:
        await db.delete(existing)
        await db.commit()
        return Message(detail="Usunięto z ulubionych.")
    db.add(Favorite(user_id=user.id, salon_id=salon_id))
    await db.commit()
    return Message(detail="Dodano do ulubionych.")


@router.get("/{salon_id}/gallery", response_model=List[GalleryImageOut])
async def gallery(salon_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    rows = (
        await db.execute(select(GalleryImage).where(GalleryImage.salon_id == salon_id).order_by(GalleryImage.sort_order))
    ).scalars().all()
    return [GalleryImageOut.model_validate(g) for g in rows]


@router.post("/{salon_id}/gallery", response_model=GalleryImageOut, status_code=201)
async def add_gallery_image(
    salon_id: uuid.UUID,
    payload: GalleryImageCreate,
    user: User = Depends(require_roles(UserRole.BARBER)),
    db: AsyncSession = Depends(get_db),
):
    svc = SalonService(db)
    await svc.get_owned(salon_id, user)
    img = GalleryImage(salon_id=salon_id, url=payload.url, caption=payload.caption)
    db.add(img)
    await db.commit()
    await db.refresh(img)
    return GalleryImageOut.model_validate(img)


@router.delete("/{salon_id}/gallery/{image_id}", response_model=Message)
async def delete_gallery_image(
    salon_id: uuid.UUID,
    image_id: uuid.UUID,
    user: User = Depends(require_roles(UserRole.BARBER)),
    db: AsyncSession = Depends(get_db),
):
    svc = SalonService(db)
    await svc.get_owned(salon_id, user)
    img = await db.get(GalleryImage, image_id)
    if not img or img.salon_id != salon_id:
        raise NotFoundError("Zdjęcie nie istnieje.")
    await db.delete(img)
    await db.commit()
    return Message(detail="Zdjęcie usunięte.")
