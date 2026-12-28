"""Wyszukiwanie i zarządzanie salonami."""
from __future__ import annotations

import math
import re
import uuid
from datetime import date, datetime, timedelta, timezone
from typing import List, Optional, Tuple

from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError, ValidationError
from app.models.booking import Booking
from app.models.engagement import Favorite
from app.models.engagement import GalleryImage
from app.models.review import Review, ReviewStatus
from app.models.salon import Salon, SalonEmployee, SalonPlan, SalonType
from app.models.service import Service, ServiceCategory
from app.models.user import User, UserRole
from app.schemas.salon import SalonCreate, SalonUpdate
from app.services.availability_service import AvailabilityService


def slugify(value: str) -> str:
    value = value.lower().strip()
    value = re.sub(r"[ąàä]", "a", value)
    value = re.sub(r"[ćç]", "c", value)
    value = re.sub(r"[ęèé]", "e", value)
    value = re.sub(r"[ł]", "l", value)
    value = re.sub(r"[ńñ]", "n", value)
    value = re.sub(r"[óòö]", "o", value)
    value = re.sub(r"[śš]", "s", value)
    value = re.sub(r"[źżž]", "z", value)
    value = re.sub(r"[^a-z0-9]+", "-", value).strip("-")
    return value or "salon"


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


class SalonService:
    def __init__(self, db: AsyncSession):
        self.db = db

    # ---------------------------------------------------------------- create
    async def create(self, data: SalonCreate, owner: User) -> Salon:
        if owner.role == UserRole.CLIENT:
            owner.role = UserRole.BARBER
        existing = (await self.db.execute(select(Salon).where(Salon.owner_id == owner.id))).scalars().all()
        if len(existing) >= 1 and owner.role != UserRole.ADMIN and False:
            pass
        base_slug = slugify(data.name)
        slug = base_slug
        i = 1
        while (await self.db.execute(select(Salon).where(Salon.slug == slug))).scalar_one_or_none():
            i += 1
            slug = f"{base_slug}-{i}"
        salon = Salon(owner_id=owner.id, slug=slug, **data.model_dump())
        self.db.add(salon)
        await self.db.flush()
        owner.salon_id = salon.id
        await self.db.commit()
        await self.db.refresh(salon)
        return salon

    async def update(self, salon_id: uuid.UUID, data: SalonUpdate, actor: User) -> Salon:
        salon = await self.get_owned(salon_id, actor)
        for field, value in data.model_dump(exclude_unset=True).items():
            setattr(salon, field, value)
        await self.db.commit()
        await self.db.refresh(salon)
        return salon

    async def get_owned(self, salon_id: uuid.UUID, actor: User) -> Salon:
        salon = await self.db.get(Salon, salon_id)
        if not salon:
            raise NotFoundError("Salon nie istnieje.")
        if actor.role != UserRole.ADMIN and salon.owner_id != actor.id:
            raise ForbiddenError("Nie jesteś właścicielem tego salonu.")
        return salon

    async def get(self, salon_id: uuid.UUID) -> Salon:
        salon = await self.db.get(Salon, salon_id)
        if not salon:
            raise NotFoundError("Salon nie istnieje.")
        return salon

    async def get_by_slug(self, slug: str) -> Salon:
        salon = (await self.db.execute(select(Salon).where(Salon.slug == slug))).scalar_one_or_none()
        if not salon:
            raise NotFoundError("Salon nie istnieje.")
        return salon

    # ---------------------------------------------------------------- search
    async def search(
        self,
        *,
        query: Optional[str] = None,
        city: Optional[str] = None,
        service_category: Optional[ServiceCategory] = None,
        salon_type: Optional[SalonType] = None,
        min_price: Optional[float] = None,
        max_price: Optional[float] = None,
        min_rating: Optional[float] = None,
        available_on: Optional[date] = None,
        available_from: Optional[str] = None,
        available_to: Optional[str] = None,
        lat: Optional[float] = None,
        lng: Optional[float] = None,
        max_distance_km: Optional[float] = None,
        sort: str = "popularity",
        page: int = 1,
        size: int = 12,
    ) -> Tuple[List[dict], int]:
        stmt = select(Salon).where(Salon.is_active.is_(True))
        if city:
            pattern = f"%{city.strip().lower()}%"
            stmt = stmt.where(func.lower(Salon.city).like(pattern))
        if salon_type:
            stmt = stmt.where(Salon.type == salon_type)
        if min_rating:
            stmt = stmt.where(Salon.rating_avg >= min_rating)
        if query:
            q = f"%{query.strip().lower()}%"
            stmt = stmt.where(
                or_(
                    func.lower(Salon.name).like(q),
                    func.lower(Salon.city).like(q),
                    func.lower(func.coalesce(Salon.description, "")).like(q),
                )
            )

        salons = (await self.db.execute(stmt)).scalars().all()
        if not salons:
            return [], 0

        ids = [s.id for s in salons]
        services_by_salon: dict[uuid.UUID, List[Service]] = {sid: [] for sid in ids}
        svc_rows = (await self.db.execute(select(Service).where(Service.salon_id.in_(ids), Service.is_active.is_(True)))).scalars().all()
        for s in svc_rows:
            services_by_salon[s.salon_id].append(s)

        emp_by_salon: dict[uuid.UUID, List[SalonEmployee]] = {sid: [] for sid in ids}
        emp_rows = (
            await self.db.execute(
                select(SalonEmployee).where(SalonEmployee.salon_id.in_(ids), SalonEmployee.is_active.is_(True)).order_by(SalonEmployee.sort_order)
            )
        ).scalars().all()
        for e in emp_rows:
            emp_by_salon[e.salon_id].append(e)

        # filtr ceny (na podstawie usług) i kategorii
        filtered: List[Salon] = []
        for salon in salons:
            svcs = services_by_salon[salon.id]
            if service_category:
                svcs_cat = [s for s in svcs if s.category == service_category]
                if not svcs_cat:
                    continue
            if min_price is not None or max_price is not None:
                prices = [float(s.price) for s in svcs]
                if not prices:
                    continue
                lo, hi = min(prices), max(prices)
                if max_price is not None and lo > max_price:
                    continue
                if min_price is not None and hi < min_price:
                    continue
            if max_distance_km is not None and lat is not None and lng is not None:
                if salon.latitude is None or salon.longitude is None:
                    continue
                d = haversine_km(lat, lng, salon.latitude, salon.longitude)
                if d > max_distance_km:
                    continue
            filtered.append(salon)

        # dostępność – tylko gdy filtr aktywny
        avail_service = AvailabilityService(self.db)
        cards: List[dict] = []
        for salon in filtered:
            svcs = services_by_salon[salon.id]
            emps = emp_by_salon[salon.id]
            prices = [float(s.price) for s in svcs]
            card = {
                "id": salon.id,
                "slug": salon.slug,
                "name": salon.name,
                "type": salon.type,
                "city": salon.city,
                "street": salon.street,
                "rating_avg": salon.rating_avg,
                "rating_count": salon.rating_count,
                "price_min": min(prices) if prices else None,
                "price_max": max(prices) if prices else None,
                "cover_image_url": salon.cover_image_url,
                "is_verified": salon.is_verified,
                "is_promoted": salon.is_promoted,
                "plan": salon.plan,
                "barber_name": emps[0].full_name if emps else None,
                "next_available_at": None,
                "distance_km": haversine_km(lat, lng, salon.latitude, salon.longitude) if (lat is not None and lng is not None and salon.latitude is not None and salon.longitude is not None) else None,
                "employees_count": len(emps),
                "services_count": len(svcs),
                "bookings_count": salon.bookings_count,
                "latitude": salon.latitude,
                "longitude": salon.longitude,
            }
            # najbliższy termin (dla karty lub filtra dostępności)
            if emps and svcs:
                probe_service = svcs[0]
                next_slot = await avail_service.next_available(salon.id, probe_service.id, days=21)
                card["next_available_at"] = next_slot["start_at"] if next_slot else None
                if available_on is not None:
                    ok = await avail_service.available_slots(salon.id, probe_service.id, available_on)
                    if not ok:
                        continue
                if available_from or available_to:
                    t = card["next_available_at"]
                    if t is None:
                        continue
                    tdate = t.date()
                    if available_from and tdate < available_from:
                        continue
                    if available_to and tdate > available_to:
                        continue
            elif available_on or available_from or available_to:
                continue
            cards.append(card)

        # sortowanie
        if sort == "rating":
            cards.sort(key=lambda c: (-c["rating_avg"], -c["rating_count"]))
        elif sort == "price_asc":
            cards.sort(key=lambda c: (c["price_min"] is None, c["price_min"] or 0))
        elif sort == "price_desc":
            cards.sort(key=lambda c: (-(c["price_min"] or 0),))
        elif sort == "distance" and lat is not None and lng is not None:
            cards.sort(key=lambda c: (c["distance_km"] is None, c["distance_km"] or 0))
        elif sort == "soonest":
            cards.sort(key=lambda c: (c["next_available_at"] is None, c["next_available_at"] or datetime.max.replace(tzinfo=timezone.utc)))
        else:  # popularity
            cards.sort(key=lambda c: (c["is_promoted"], c["bookings_count"], c["rating_avg"]), reverse=True)

        total = len(cards)
        start = (page - 1) * size
        return cards[start:start + size], total

    # ---------------------------------------------------------------- detail
    async def detail(self, salon_id: uuid.UUID, viewer: Optional[User] = None) -> dict:
        salon = await self.get(salon_id)
        employees = (
            await self.db.execute(
                select(SalonEmployee)
                .options(selectinload(SalonEmployee.working_hours))
                .where(SalonEmployee.salon_id == salon_id, SalonEmployee.is_active.is_(True))
                .order_by(SalonEmployee.sort_order, SalonEmployee.full_name)
            )
        ).scalars().all()
        services = (
            await self.db.execute(
                select(Service)
                .options(selectinload(Service.barbers))
                .where(Service.salon_id == salon_id, Service.is_active.is_(True))
                .order_by(Service.sort_order, Service.name)
            )
        ).scalars().all()
        gallery = (
            await self.db.execute(select(GalleryImage).where(GalleryImage.salon_id == salon_id).order_by(GalleryImage.sort_order))
        ).scalars().all()
        is_fav = False
        if viewer:
            is_fav = bool(
                (await self.db.execute(select(Favorite).where(Favorite.user_id == viewer.id, Favorite.salon_id == salon_id))).scalar_one_or_none()
            )
        return {
            "salon": salon,
            "employees": employees,
            "services": services,
            "gallery": gallery,
            "is_favorite": is_fav,
        }

    # ------------------------------------------------------------- analytics
    async def recompute_rating(self, salon_id: uuid.UUID) -> None:
        rows = (
            await self.db.execute(
                select(Review.rating).where(Review.salon_id == salon_id, Review.status == ReviewStatus.PUBLISHED)
            )
        ).scalars().all()
        salon = await self.db.get(Salon, salon_id)
        if salon:
            salon.rating_count = len(rows)
            salon.rating_avg = round(sum(rows) / len(rows), 2) if rows else 0.0

    async def recompute_employee_rating(self, employee_id: uuid.UUID) -> None:
        rows = (
            await self.db.execute(
                select(Review.rating).where(Review.employee_id == employee_id, Review.status == ReviewStatus.PUBLISHED)
            )
        ).scalars().all()
        emp = await self.db.get(SalonEmployee, employee_id)
        if emp:
            emp.rating_count = len(rows)
            emp.rating_avg = round(sum(rows) / len(rows), 2) if rows else 0.0
