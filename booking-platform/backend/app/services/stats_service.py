"""Statystyki salonu (dashboard fryzjera)."""
from __future__ import annotations

import uuid
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import List, Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.booking import Booking, BookingStatus
from app.models.service import Service
from app.models.user import User

ACTIVE = (BookingStatus.PENDING, BookingStatus.CONFIRMED)


def _utc(d: date) -> datetime:
    return datetime.combine(d, datetime.min.time(), tzinfo=timezone.utc)


class StatsService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def salon_stats(self, salon_id: uuid.UUID, *, now: Optional[datetime] = None) -> dict:
        now = now or datetime.now(timezone.utc)
        today = now.date()
        week_start = today - timedelta(days=today.weekday())
        month_start = today.replace(day=1)

        bookings = (
            await self.db.execute(select(Booking).where(Booking.salon_id == salon_id))
        ).scalars().all()

        today_count = sum(1 for b in bookings if b.start_at.date() == today and b.status in ACTIVE)
        upcoming = [b for b in bookings if b.start_at >= now and b.status in ACTIVE]
        week_count = sum(1 for b in bookings if week_start <= b.start_at.date() <= week_start + timedelta(days=6) and b.status in ACTIVE)
        month_revenue = sum(
            float(b.price) for b in bookings
            if b.start_at.date() >= month_start and b.start_at.date() <= today and b.status in (BookingStatus.COMPLETED, BookingStatus.CONFIRMED)
        )
        expected = sum(float(b.price) for b in upcoming)

        client_ids = {b.client_id for b in bookings if b.client_id}
        new_clients = len({b.client_id for b in bookings if b.client_id and b.created_at.date() >= today - timedelta(days=30)})

        service_counts: dict[uuid.UUID, int] = {}
        for b in bookings:
            if b.status == BookingStatus.CANCELLED:
                continue
            service_counts[b.service_id] = service_counts.get(b.service_id, 0) + 1

        top_services: List[dict] = []
        if service_counts:
            svcs = (
                await self.db.execute(select(Service).where(Service.id.in_(list(service_counts.keys()))))
            ).scalars().all()
            name_by_id = {s.id: s.name for s in svcs}
            top_services = sorted(
                [{"service_id": str(k), "name": name_by_id.get(k, ""), "count": v} for k, v in service_counts.items()],
                key=lambda x: -x["count"],
            )[:5]

        by_day = []
        for offset in range(6, -1, -1):
            d = today - timedelta(days=offset)
            cnt = sum(1 for b in bookings if b.start_at.date() == d and b.status != BookingStatus.CANCELLED)
            by_day.append({"date": d.isoformat(), "count": cnt})

        by_status = {s.value: sum(1 for b in bookings if b.status == s) for s in BookingStatus}
        completed = by_status.get("completed", 0)
        total_non_cancelled = sum(v for k, v in by_status.items() if k != "cancelled")
        completion_rate = round(completed / total_non_cancelled * 100, 1) if total_non_cancelled else 0.0

        return {
            "today_count": today_count,
            "upcoming_count": len(upcoming),
            "week_count": week_count,
            "month_revenue": round(month_revenue, 2),
            "expected_revenue": round(expected, 2),
            "new_clients": new_clients,
            "total_clients": len(client_ids),
            "top_services": top_services,
            "completion_rate": completion_rate,
            "by_day": by_day,
            "by_status": by_status,
        }
