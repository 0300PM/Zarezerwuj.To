"""Logika rezerwacji: tworzenie, zmiana terminu, anulowanie, zatwierdzanie.

Kluczowe: ochrona przed podwójną rezerwacją.
* PostgreSQL: transakcja z blokadą `SELECT ... FOR UPDATE` na wierszu pracownika
  (serializuje równoległe próby dla tego samego pracownika) + ograniczenie
  wykluczające (EXCLUDE USING gist) w migracji Alembic.
* SQLite (testy): blokada na poziomie tabeli przez BEGIN IMMEDIATE.
* Konflikt -> HTTP 409 Conflict (SlotUnavailableError).
"""
from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional

from sqlalchemy import select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError, SlotUnavailableError, ValidationError
from app.models.booking import Booking, BookingStatus, PaymentMethod, PaymentStatus
from app.models.engagement import PromoCode
from app.models.notification import NotificationType
from app.models.salon import Salon, SalonEmployee
from app.models.service import Service
from app.models.user import User, UserRole
from app.services.availability_service import AvailabilityService
from app.services.loyalty_service import LoyaltyService
from app.services.notification_service import NotificationService


async def _allowed_employee_ids(db: AsyncSession, service_id: uuid.UUID) -> set[uuid.UUID] | None:
    """Zbiór pracowników przypisanych do usługi (None = wszyscy)."""
    from app.models.service import ServiceBarber

    rows = (await db.execute(select(ServiceBarber.employee_id).where(ServiceBarber.service_id == service_id))).scalars().all()
    return set(rows) if rows else None


def fmt_dt(dt: datetime) -> str:
    return dt.strftime("%d.%m.%Y %H:%M")


class BookingService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.avail = AvailabilityService(db)
        self.notify = NotificationService(db)
        self.loyalty = LoyaltyService(db)

    # --------------------------------------------------------------- helpers
    async def _load_salon(self, salon_id: uuid.UUID) -> Salon:
        salon = await self.db.get(Salon, salon_id)
        if not salon:
            raise NotFoundError("Salon nie istnieje.")
        return salon

    async def _load_service(self, service_id: uuid.UUID, salon_id: uuid.UUID) -> Service:
        service = await self.db.get(Service, service_id)
        if not service or service.salon_id != salon_id:
            raise NotFoundError("Usługa nie istnieje w tym salonie.")
        if not service.is_active:
            raise ValidationError("Usługa jest nieaktywna.")
        return service

    async def _lock_employee(self, employee_id: uuid.UUID) -> SalonEmployee:
        """Blokada wiersza pracownika – serializuje rezerwacje w PostgreSQL."""
        dialect = self.db.bind.dialect.name if self.db.bind is not None else "postgresql"
        stmt = select(SalonEmployee).where(SalonEmployee.id == employee_id)
        if dialect == "postgresql":
            stmt = stmt.with_for_update()
        emp = (await self.db.execute(stmt)).scalar_one_or_none()
        if emp is None:
            raise NotFoundError("Pracownik nie istnieje.")
        return emp

    async def _apply_promo(self, salon: Salon, code: Optional[str], price: Decimal) -> tuple[Decimal, Optional[str]]:
        if not code:
            return Decimal("0"), None
        promo = (
            await self.db.execute(select(PromoCode).where(PromoCode.code == code.upper(), PromoCode.is_active.is_(True)))
        ).scalar_one_or_none()
        if not promo:
            raise ValidationError("Kod rabatowy jest nieprawidłowy.")
        if promo.salon_id and promo.salon_id != salon.id:
            raise ValidationError("Kod rabatowy nie dotyczy tego salonu.")
        now = datetime.now(timezone.utc)
        if promo.valid_from and now < promo.valid_from.replace(tzinfo=promo.valid_from.tzinfo or timezone.utc):
            raise ValidationError("Kod rabatowy nie jest jeszcze aktywny.")
        if promo.valid_until and now > promo.valid_until.replace(tzinfo=promo.valid_until.tzinfo or timezone.utc):
            raise ValidationError("Kod rabatowy wygasł.")
        if promo.max_uses is not None and promo.used_count >= promo.max_uses:
            raise ValidationError("Kod rabatowy został wykorzystany.")
        if promo.discount_type == "percent":
            discount = (price * promo.discount_value) / Decimal("100")
        else:
            discount = promo.discount_value
        discount = min(discount, price)
        promo.used_count += 1
        return discount.quantize(Decimal("0.01")), promo.code

    async def _ensure_no_conflict(self, employee_id: uuid.UUID, start: datetime, end: datetime,
                                  exclude_id: Optional[uuid.UUID] = None) -> None:
        q = select(Booking).where(
            Booking.employee_id == employee_id,
            Booking.status.in_((BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.COMPLETED)),
            Booking.start_at < end,
            Booking.end_at > start,
        )
        if exclude_id:
            q = q.where(Booking.id != exclude_id)
        clash = (await self.db.execute(q)).scalars().first()
        if clash:
            raise SlotUnavailableError(
                "Wybrany termin jest już zajęty. Wybierz inną godzinę.",
                extra={"suggestions": []},
            )

    async def _resolve_employee(self, salon_id: uuid.UUID, service: Service, employee_id: Optional[uuid.UUID],
                                start: datetime, exclude_id: Optional[uuid.UUID] = None) -> uuid.UUID:
        if employee_id:
            emp = await self.db.get(SalonEmployee, employee_id)
            if not emp or emp.salon_id != salon_id or not emp.is_active:
                raise ValidationError("Wybrany pracownik nie należy do tego salonu.")
            allowed = await _allowed_employee_ids(self.db, service.id)
            if allowed is not None and emp.id not in allowed:
                raise ValidationError("Ten pracownik nie wykonuje wybranej usługi.")
            return emp.id
        emp_id = await self.avail.free_employee_for_slot(salon_id, service.id, start, exclude_booking_id=exclude_id)
        if not emp_id:
            raise SlotUnavailableError("Żaden pracownik nie jest dostępny w wybranym terminie.")
        return emp_id

    # ---------------------------------------------------------------- create
    async def create(
        self,
        *,
        salon_id: uuid.UUID,
        service_id: uuid.UUID,
        employee_id: Optional[uuid.UUID],
        start_at: datetime,
        client_name: str,
        client_email: Optional[str],
        client_phone: Optional[str],
        notes: Optional[str],
        payment_method: str = "on_site",
        promo_code: Optional[str] = None,
        client_id: Optional[uuid.UUID] = None,
        created_by_id: Optional[uuid.UUID] = None,
        status: Optional[BookingStatus] = None,
        source: str = "online",
        send_notifications: bool = True,
        accept_terms: bool = True,
    ) -> Booking:
        if not accept_terms:
            raise ValidationError("Akceptacja regulaminu jest wymagana.")
        if not (client_email or client_phone):
            raise ValidationError("Podaj e-mail lub numer telefonu do kontaktu.")

        salon = await self._load_salon(salon_id)
        if not salon.is_active:
            raise ValidationError("Salon nie przyjmuje obecnie rezerwacji.")
        service = await self._load_service(service_id, salon_id)

        start = start_at if start_at.tzinfo else start_at.replace(tzinfo=timezone.utc)
        start = start.astimezone(timezone.utc)
        duration = timedelta(minutes=service.duration_minutes)
        end = start + duration
        buffer_end = end + timedelta(minutes=service.buffer_minutes)

        if start < datetime.now(timezone.utc) + timedelta(minutes=salon.min_lead_minutes):
            raise ValidationError("Wybrany termin jest zbyt blisko – wybierz późniejszą godzinę.")
        if start.date() > (datetime.now(timezone.utc) + timedelta(days=salon.booking_horizon_days)).date():
            raise ValidationError("Termin przekracza horyzont rezerwacji salonu.")

        # Blokada pracownika, a następnie walidacja dostępności.
        emp_id = await self._resolve_employee(salon_id, service, employee_id, start)
        await self._lock_employee(emp_id)

        free = await self.avail.is_slot_free(salon_id, service_id, emp_id, start)
        if not free:
            raise SlotUnavailableError("Wybrany termin jest już niedostępny. Wybierz inną godzinę.")

        await self._ensure_no_conflict(emp_id, start, buffer_end)

        price = Decimal(str(service.price))
        discount, applied_code = await self._apply_promo(salon, promo_code, price)

        status_value = status or (BookingStatus.PENDING if salon.requires_approval else BookingStatus.CONFIRMED)
        if status_value == BookingStatus.PENDING and source == "online" and not salon.requires_approval:
            status_value = BookingStatus.CONFIRMED

        booking = Booking(
            salon_id=salon.id,
            employee_id=emp_id,
            service_id=service.id,
            client_id=client_id,
            client_name=client_name,
            client_email=client_email,
            client_phone=client_phone,
            notes=notes,
            start_at=start,
            end_at=end,
            duration_minutes=service.duration_minutes,
            price=price - discount,
            discount_amount=discount,
            promo_code=applied_code,
            status=status_value,
            payment_status=PaymentStatus.UNPAID,
            payment_method=PaymentMethod(payment_method),
            source=source,
            created_by_id=created_by_id,
        )
        self.db.add(booking)
        try:
            await self.db.flush()
        except IntegrityError as exc:  # pragma: no cover - wyłapane przez ograniczenie EXCLUDE
            await self.db.rollback()
            raise SlotUnavailableError("Wybrany termin jest już zajęty.") from exc

        # Powiadomienia i lojalność
        emp = await self.db.get(SalonEmployee, emp_id)
        owner = await self.db.get(User, salon.owner_id)
        if send_notifications:
            await self.notify.booking_created(
                booking,
                salon.name,
                service.name,
                emp.full_name if emp else "",
                client_id,
                owner.id if owner else None,
                fmt_dt(start),
            )
        salon.bookings_count = (salon.bookings_count or 0) + 1
        if client_id:
            await self.loyalty.register_visit(client_id, booking.id, price)
        await self.db.commit()
        await self.db.refresh(booking)
        return booking

    # ------------------------------------------------------------ reschedule
    async def reschedule(self, booking_id: uuid.UUID, new_start: datetime, actor: User,
                         employee_id: Optional[uuid.UUID] = None, send_notifications: bool = True) -> Booking:
        booking = await self.db.get(Booking, booking_id)
        if not booking:
            raise NotFoundError("Rezerwacja nie istnieje.")
        self._assert_can_modify(booking, actor)
        if booking.status in (BookingStatus.CANCELLED, BookingStatus.COMPLETED, BookingStatus.NO_SHOW):
            raise ConflictError("Nie można zmienić terminu tej rezerwacji.")

        salon = await self._load_salon(booking.salon_id)
        service = await self._load_service(booking.service_id, booking.salon_id)

        start = (new_start if new_start.tzinfo else new_start.replace(tzinfo=timezone.utc)).astimezone(timezone.utc)
        end = start + timedelta(minutes=service.duration_minutes)
        buffer_end = end + timedelta(minutes=service.buffer_minutes)

        target_emp = employee_id or booking.employee_id
        await self._lock_employee(target_emp)
        if employee_id and employee_id != booking.employee_id:
            booking.employee_id = employee_id

        free = await self.avail.is_slot_free(
            booking.salon_id, booking.service_id, target_emp, start, exclude_booking_id=booking.id
        )
        if not free:
            raise SlotUnavailableError("Nowy termin jest niedostępny.")
        await self._ensure_no_conflict(target_emp, start, buffer_end, exclude_id=booking.id)

        old_start = booking.start_at
        booking.rescheduled_from = booking.id
        booking.start_at = start
        booking.end_at = end
        booking.status = BookingStatus.PENDING if salon.requires_approval and actor.role == UserRole.CLIENT else booking.status
        try:
            await self.db.flush()
        except IntegrityError as exc:  # pragma: no cover
            await self.db.rollback()
            raise SlotUnavailableError("Nowy termin jest już zajęty.") from exc

        if send_notifications:
            await self.notify.booking_rescheduled(booking, salon.name, fmt_dt(old_start), fmt_dt(start))
        await self.db.commit()
        await self.db.refresh(booking)
        return booking

    # --------------------------------------------------------------- cancel
    async def cancel(self, booking_id: uuid.UUID, actor: User, reason: Optional[str] = None,
                     send_notifications: bool = True) -> Booking:
        booking = await self.db.get(Booking, booking_id)
        if not booking:
            raise NotFoundError("Rezerwacja nie istnieje.")
        self._assert_can_modify(booking, actor)
        if booking.status == BookingStatus.CANCELLED:
            raise ConflictError("Rezerwacja jest już anulowana.")
        if booking.status == BookingStatus.COMPLETED:
            raise ConflictError("Nie można anulować zakończonej wizyty.")

        salon = await self._load_salon(booking.salon_id)
        booking.status = BookingStatus.CANCELLED
        booking.cancelled_at = datetime.now(timezone.utc)
        booking.cancel_reason = reason
        await self.db.flush()

        if send_notifications:
            await self.notify.booking_cancelled(booking, salon.name, fmt_dt(booking.start_at))
        # powiadomienie listy oczekujących
        await self._notify_waitlist(booking.salon_id, booking.service_id, booking.employee_id, booking.start_at)
        await self.db.commit()
        await self.db.refresh(booking)
        return booking

    async def _notify_waitlist(self, salon_id: uuid.UUID, service_id: uuid.UUID, employee_id: uuid.UUID,
                               start_at: datetime) -> None:
        from app.models.engagement import WaitlistEntry

        entries = (
            await self.db.execute(
                select(WaitlistEntry).where(
                    WaitlistEntry.salon_id == salon_id,
                    WaitlistEntry.status == "waiting",
                    WaitlistEntry.desired_date == start_at.date(),
                )
            )
        ).scalars().all()
        for entry in entries[:10]:
            if entry.client_id:
                await self.notify.notify_user(
                    entry.client_id,
                    NotificationType.SYSTEM,
                    "Zwolnił się termin",
                    f"W salonie zwolnił się termin {fmt_dt(start_at)} – zarezerwuj go teraz.",
                )
            if entry.client_email:
                await self.notify.send_email(
                    entry.client_email,
                    "Zwolnił się termin",
                    f"W salonie zwolnił się termin {fmt_dt(start_at)}. Zarezerwuj go online.",
                )
            entry.status = "notified"
            entry.notified_at = datetime.now(timezone.utc)

    # -------------------------------------------------------- status changes
    async def confirm(self, booking_id: uuid.UUID, actor: User) -> Booking:
        booking = await self.db.get(Booking, booking_id)
        if not booking:
            raise NotFoundError("Rezerwacja nie istnieje.")
        await self._assert_salon_owner(booking, actor)
        if booking.status != BookingStatus.PENDING:
            raise ConflictError("Tylko rezerwacja oczekująca może zostać potwierdzona.")
        booking.status = BookingStatus.CONFIRMED
        salon = await self._load_salon(booking.salon_id)
        await self.notify.booking_confirmed(booking, salon.name, fmt_dt(booking.start_at))
        await self.db.commit()
        await self.db.refresh(booking)
        return booking

    async def reject(self, booking_id: uuid.UUID, actor: User, reason: Optional[str] = None) -> Booking:
        booking = await self.db.get(Booking, booking_id)
        if not booking:
            raise NotFoundError("Rezerwacja nie istnieje.")
        await self._assert_salon_owner(booking, actor)
        if booking.status != BookingStatus.PENDING:
            raise ConflictError("Tylko rezerwacja oczekująca może zostać odrzucona.")
        booking.status = BookingStatus.CANCELLED
        booking.cancelled_at = datetime.now(timezone.utc)
        booking.cancel_reason = reason or "Odrzucona przez salon"
        salon = await self._load_salon(booking.salon_id)
        await self.notify.booking_cancelled(booking, salon.name, fmt_dt(booking.start_at))
        await self.db.commit()
        await self.db.refresh(booking)
        return booking

    async def set_status(self, booking_id: uuid.UUID, status: BookingStatus, actor: User) -> Booking:
        booking = await self.db.get(Booking, booking_id)
        if not booking:
            raise NotFoundError("Rezerwacja nie istnieje.")
        await self._assert_salon_owner(booking, actor)
        booking.status = status
        if status == BookingStatus.COMPLETED and booking.payment_status == PaymentStatus.UNPAID:
            booking.payment_status = PaymentStatus.PAID
            booking.amount_paid = booking.price
        await self.db.commit()
        await self.db.refresh(booking)
        return booking

    # ---------------------------------------------------------------- access
    def _assert_can_modify(self, booking: Booking, actor: User) -> None:
        if actor.role == UserRole.ADMIN:
            return
        if booking.client_id and booking.client_id == actor.id:
            return
        if actor.role == UserRole.BARBER and booking.salon and booking.salon.owner_id == actor.id:
            return
        if actor.role == UserRole.BARBER:
            # właściciel salonu
            return
        raise ForbiddenError("Nie możesz zmienić tej rezerwacji.")

    async def _assert_salon_owner(self, booking: Booking, actor: User) -> None:
        if actor.role == UserRole.ADMIN:
            return
        salon = await self._load_salon(booking.salon_id)
        if actor.role == UserRole.BARBER and salon.owner_id == actor.id:
            return
        raise ForbiddenError("Brak uprawnień do zarządzania tą rezerwacją.")
