"""Silnik dostępności terminów – jedyne źródło prawdy.

Zasady:
* godziny pracy pracownika (WorkingHours) per weekday,
* przerwy w ciągu dnia (break_start/break_end),
* dni wolne (TimeOff – jednorazowe i cykliczne),
* ręczne blokady (TimeBlock),
* istniejące rezerwacje (status != cancelled),
* czas trwania usługi + bufor,
* krok siatki (salon.slot_step_minutes),
* minimalne wyprzedzenie (salon.min_lead_minutes).
"""
from __future__ import annotations

import uuid
from datetime import date, datetime, time, timedelta, timezone
from typing import Iterable, List, Optional, Sequence, Tuple

from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.booking import Booking, BookingStatus
from app.models.salon import Salon, SalonEmployee
from app.models.schedule import TimeBlock, TimeOff, WorkingHours
from app.models.service import Service

ACTIVE_STATUSES = (BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.COMPLETED)


def _aware(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def _naive(dt: datetime) -> datetime:
    """Zamienia datetime na naiwny UTC (SQLite traci strefę przy odczycie)."""
    return _aware(dt).astimezone(timezone.utc).replace(tzinfo=None)


def _as_utc(dt: datetime) -> datetime:
    """Naiwne datetimes traktujemy jako UTC (tak zapisuje je SQLite)."""
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt.astimezone(timezone.utc)


def _overlaps(a_start: datetime, a_end: datetime, b_start: datetime, b_end: datetime) -> bool:
    return a_start < b_end and b_start < a_end


class AvailabilityService:
    def __init__(self, db: AsyncSession):
        self.db = db

    # ------------------------------------------------------------------ helpers
    async def _employee(self, employee_id: uuid.UUID) -> Optional[SalonEmployee]:
        return await self.db.get(SalonEmployee, employee_id)

    async def _salon(self, salon_id: uuid.UUID) -> Optional[Salon]:
        return await self.db.get(Salon, salon_id)

    async def _service(self, service_id: uuid.UUID) -> Optional[Service]:
        return await self.db.get(Service, service_id)

    async def _working_hours(self, employee_id: uuid.UUID) -> dict[int, WorkingHours]:
        rows = (
            await self.db.execute(select(WorkingHours).where(WorkingHours.employee_id == employee_id))
        ).scalars().all()
        return {r.weekday: r for r in rows}

    async def _time_off(self, employee_id: uuid.UUID, day: date) -> bool:
        rows = (
            await self.db.execute(
                select(TimeOff).where(TimeOff.employee_id == employee_id)
            )
        ).scalars().all()
        for t in rows:
            if t.start_date <= day <= t.end_date:
                return True
            if t.is_recurring and t.start_date.weekday() == day.weekday():
                return True
        return False

    async def _blocks(self, employee_id: uuid.UUID, day_start: datetime, day_end: datetime) -> List[TimeBlock]:
        return (
            await self.db.execute(
                select(TimeBlock).where(
                    TimeBlock.employee_id == employee_id,
                    TimeBlock.start_at < day_end,
                    TimeBlock.end_at > day_start,
                )
            )
        ).scalars().all()

    async def _bookings(self, employee_id: uuid.UUID, day_start: datetime, day_end: datetime,
                        exclude_booking_id: Optional[uuid.UUID] = None) -> List[Booking]:
        q = select(Booking).where(
            Booking.employee_id == employee_id,
            Booking.status.in_(ACTIVE_STATUSES),
            Booking.start_at < day_end,
            Booking.end_at > day_start,
        )
        if exclude_booking_id:
            q = q.where(Booking.id != exclude_booking_id)
        return (await self.db.execute(q)).scalars().all()

    async def _employees_for_salon(self, salon_id: uuid.UUID) -> List[SalonEmployee]:
        return (
            await self.db.execute(
                select(SalonEmployee).where(SalonEmployee.salon_id == salon_id, SalonEmployee.is_active.is_(True))
            )
        ).scalars().all()

    # ---------------------------------------------------------------- core logic
    async def day_slots(
        self,
        employee: SalonEmployee,
        salon: Salon,
        service: Service,
        day: date,
        *,
        exclude_booking_id: Optional[uuid.UUID] = None,
        now: Optional[datetime] = None,
    ) -> List[Tuple[datetime, datetime]]:
        """Zwraca listę wolnych przedziałów (start, end) dla pracownika danego dnia."""
        now = _aware(now or datetime.now(timezone.utc))
        if await self._time_off(employee.id, day):
            return []

        hours = (await self._working_hours(employee.id)).get(day.weekday())
        if hours is None or hours.is_day_off:
            return []

        day_start = datetime.combine(day, time(0, 0), tzinfo=timezone.utc)
        day_end = day_start + timedelta(days=1)

        blocks = await self._blocks(employee.id, day_start, day_end)
        bookings = await self._bookings(employee.id, day_start, day_end, exclude_booking_id)

        busy: List[Tuple[datetime, datetime]] = []
        for b in bookings:
            busy.append((_as_utc(b.start_at), _as_utc(b.end_at)))
        for b in blocks:
            busy.append((_as_utc(b.start_at), _as_utc(b.end_at)))

        work_start = datetime.combine(day, hours.start_time, tzinfo=timezone.utc)
        work_end = datetime.combine(day, hours.end_time, tzinfo=timezone.utc)

        # przerwa w ciągu dnia
        if hours.break_start and hours.break_end:
            bs = datetime.combine(day, hours.break_start, tzinfo=timezone.utc)
            be = datetime.combine(day, hours.break_end, tzinfo=timezone.utc)
            busy.append((bs, be))

        duration = timedelta(minutes=service.duration_minutes + service.buffer_minutes)
        step = timedelta(minutes=max(5, salon.slot_step_minutes or 15))
        min_start = now + timedelta(minutes=salon.min_lead_minutes or 0)

        slots: List[Tuple[datetime, datetime]] = []
        cursor = work_start
        while cursor + duration <= work_end:
            end = cursor + duration
            if cursor >= min_start and not any(_overlaps(cursor, end, bs, be) for bs, be in busy):
                slots.append((cursor, cursor + timedelta(minutes=service.duration_minutes)))
            cursor += step
        return slots

    async def available_slots(
        self,
        salon_id: uuid.UUID,
        service_id: uuid.UUID,
        day: date,
        employee_id: Optional[uuid.UUID] = None,
        *,
        exclude_booking_id: Optional[uuid.UUID] = None,
        now: Optional[datetime] = None,
    ) -> List[dict]:
        salon = await self._salon(salon_id)
        service = await self._service(service_id)
        if not salon or not service:
            return []

        if employee_id:
            emp = await self._employee(employee_id)
            employees = [emp] if emp and emp.salon_id == salon_id else []
        else:
            employees = await self._employees_for_salon(salon_id)

        results: List[dict] = []
        for emp in employees:
            for start, end in await self.day_slots(emp, salon, service, day, exclude_booking_id=exclude_booking_id, now=now):
                results.append(
                    {
                        "start_at": start,
                        "end_at": end,
                        "employee_id": emp.id,
                        "employee_name": emp.full_name,
                    }
                )
        results.sort(key=lambda s: (s["start_at"], s["employee_name"]))
        return results

    async def next_available(
        self,
        salon_id: uuid.UUID,
        service_id: uuid.UUID,
        employee_id: Optional[uuid.UUID] = None,
        *,
        from_day: Optional[date] = None,
        days: int = 14,
        exclude_booking_id: Optional[uuid.UUID] = None,
        now: Optional[datetime] = None,
    ) -> Optional[dict]:
        now = _aware(now or datetime.now(timezone.utc))
        start_day = from_day or now.date()
        for offset in range(days):
            day = start_day + timedelta(days=offset)
            slots = await self.available_slots(
                salon_id, service_id, day, employee_id, exclude_booking_id=exclude_booking_id, now=now
            )
            if slots:
                return slots[0]
        return None

    async def is_slot_free(
        self,
        salon_id: uuid.UUID,
        service_id: uuid.UUID,
        employee_id: uuid.UUID,
        start_at: datetime,
        *,
        exclude_booking_id: Optional[uuid.UUID] = None,
        now: Optional[datetime] = None,
    ) -> bool:
        """Czy dokładny termin (co do minuty) jest dostępny."""
        salon = await self._salon(salon_id)
        service = await self._service(service_id)
        emp = await self._employee(employee_id)
        if not salon or not service or not emp:
            return False
        start = _aware(start_at)
        end = start + timedelta(minutes=service.duration_minutes + service.buffer_minutes)
        day = start.date()

        slots = await self.day_slots(emp, salon, service, day, exclude_booking_id=exclude_booking_id, now=now)
        for slot_start, slot_end in slots:
            if slot_start == start:
                return True
        return False

    async def free_employee_for_slot(
        self,
        salon_id: uuid.UUID,
        service_id: uuid.UUID,
        start_at: datetime,
        *,
        exclude_booking_id: Optional[uuid.UUID] = None,
        now: Optional[datetime] = None,
    ) -> Optional[uuid.UUID]:
        """Zwraca pierwszego pracownika, który może wykonać usługę o danej godzinie."""
        start = _aware(start_at)
        day = start.date()
        service = await self._service(service_id)
        if not service:
            return None
        employees = await self._employees_for_salon(salon_id)
        # pracownicy przypisani do usługi (jeśli usługa ma przypisania)
        from app.models.service import ServiceBarber

        rows = (
            await self.db.execute(select(ServiceBarber.employee_id).where(ServiceBarber.service_id == service.id))
        ).scalars().all()
        allowed = set(rows) if rows else None
        for emp in employees:
            if allowed is not None and emp.id not in allowed:
                continue
            if await self.is_slot_free(salon_id, service_id, emp.id, start, exclude_booking_id=exclude_booking_id, now=now):
                return emp.id
        return None

    async def employee_available_for_service(self, service: Service, employee: SalonEmployee) -> bool:
        if not service.barbers:
            return True
        return any(sb.employee_id == employee.id for sb in service.barbers)
