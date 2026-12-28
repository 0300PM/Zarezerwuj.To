"""Płatności: Stripe / Przelewy24 / BLIK / na miejscu (integracja konfigurowalna)."""
import uuid
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.deps import get_current_user
from app.core.exceptions import ForbiddenError, NotFoundError, ValidationError
from app.db.session import get_db
from app.models.booking import Booking, BookingStatus, PaymentStatus
from app.models.engagement import Payment
from app.models.salon import Salon
from app.models.user import User, UserRole
from app.schemas.salon import PaymentInitRequest, PaymentOut

router = APIRouter(prefix="/payments", tags=["payments"])


def _out(p: Payment) -> PaymentOut:
    return PaymentOut(
        id=p.id,
        booking_id=p.booking_id,
        provider=p.provider,
        amount=float(p.amount),
        currency=p.currency,
        status=p.status,
        checkout_url=p.checkout_url,
        paid_at=p.paid_at,
    )


async def _get_booking(db: AsyncSession, booking_id: uuid.UUID, user: User) -> Booking:
    booking = await db.get(Booking, booking_id)
    if not booking:
        raise NotFoundError("Rezerwacja nie istnieje.")
    if user.role != UserRole.ADMIN and booking.client_id != user.id:
        raise ForbiddenError("Brak uprawnień.")
    return booking


@router.post("/init", response_model=PaymentOut)
async def init_payment(payload: PaymentInitRequest, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    booking = await _get_booking(db, payload.booking_id, user)
    if booking.status == BookingStatus.CANCELLED:
        raise ValidationError("Rezerwacja jest anulowana.")
    salon = await db.get(Salon, booking.salon_id)

    if payload.provider == "manual":
        p = Payment(booking_id=booking.id, provider="manual", amount=Decimal(str(booking.price)), currency=settings.PAYMENT_CURRENCY, status="succeeded")
        booking.payment_status = PaymentStatus.PAID
        booking.amount_paid = Decimal(str(booking.price))
        db.add(p)
        await db.commit()
        await db.refresh(p)
        return _out(p)

    if payload.provider == "deposit":
        percent = salon.deposit_percent if salon and salon.deposit_percent else settings.DEPOSIT_PERCENT
        amount = (Decimal(str(booking.price)) * Decimal(percent) / Decimal("100")).quantize(Decimal("0.01"))
    else:
        amount = Decimal(str(booking.price))

    checkout_url = None
    provider_id = None
    if payload.provider == "stripe" and settings.STRIPE_SECRET_KEY:
        import httpx

        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.post(
                "https://api.stripe.com/v1/checkout/sessions",
                auth=(settings.STRIPE_SECRET_KEY, ""),
                data={
                    "mode": "payment",
                    "line_items[0][price_data][currency]": settings.PAYMENT_CURRENCY.lower(),
                    "line_items[0][price_data][product_data][name]": f"Rezerwacja {booking.id}",
                    "line_items[0][price_data][unit_amount]": str(int(amount * 100)),
                    "line_items[0][quantity]": "1",
                    "success_url": f"{settings.GOOGLE_REDIRECT_URI.rsplit('/auth', 1)[0]}/client/bookings?paid=1",
                    "cancel_url": f"{settings.GOOGLE_REDIRECT_URI.rsplit('/auth', 1)[0]}/client/bookings?paid=0",
                },
            )
            if resp.status_code < 400:
                data = resp.json()
                checkout_url = data.get("url")
                provider_id = data.get("id")
            else:
                raise ValidationError("Nie udało się utworzyć płatności Stripe.")
    elif payload.provider in ("p24", "blik") and settings.P24_MERCHANT_ID:
        checkout_url = f"https://secure.przelewy24.pl/trnRequest/{booking.id}"
    else:
        # Tryb sandbox: symulowany link płatności (do czasu skonfigurowania kluczy API)
        checkout_url = f"https://payments.zarezerwuj.to/sandbox/{booking.id}?provider={payload.provider}&amount={amount}"

    p = Payment(
        booking_id=booking.id,
        provider=payload.provider,
        provider_payment_id=provider_id,
        amount=amount,
        currency=settings.PAYMENT_CURRENCY,
        status="pending",
        checkout_url=checkout_url,
    )
    booking.payment_status = PaymentStatus.DEPOSIT if payload.provider == "deposit" else PaymentStatus.PENDING
    booking.payment_method = __import__("app.models.booking", fromlist=["PaymentMethod"]).PaymentMethod(
        "deposit" if payload.provider == "deposit" else "online"
    )
    db.add(p)
    await db.commit()
    await db.refresh(p)
    return _out(p)


@router.post("/{payment_id}/simulate-success", response_model=PaymentOut)
async def simulate_success(payment_id: uuid.UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """Endpoint sandboxowy – potwierdza płatność bez zewnętrznego providera."""
    p = await db.get(Payment, payment_id)
    if not p:
        raise NotFoundError("Płatność nie istnieje.")
    booking = await _get_booking(db, p.booking_id, user)
    p.status = "succeeded"
    p.paid_at = __import__("datetime").datetime.now(__import__("datetime").timezone.utc)
    booking.payment_status = PaymentStatus.PAID
    booking.amount_paid = p.amount
    await db.commit()
    await db.refresh(p)
    return _out(p)


@router.post("/webhook/stripe")
async def stripe_webhook(request: Request, db: AsyncSession = Depends(get_db)):
    """Webhook Stripe (bez weryfikacji podpisu w trybie dev)."""
    data = await request.json()
    event_type = data.get("type")
    obj = data.get("data", {}).get("object", {})
    payment_id = obj.get("metadata", {}).get("payment_id") or obj.get("id")
    if event_type == "checkout.session.completed" and payment_id:
        p = (await db.execute(select(Payment).where(Payment.provider_payment_id == payment_id))).scalar_one_or_none()
        if p:
            p.status = "succeeded"
            booking = await db.get(Booking, p.booking_id)
            if booking:
                booking.payment_status = PaymentStatus.PAID
                booking.amount_paid = p.amount
            await db.commit()
    return {"received": True}


@router.get("/booking/{booking_id}", response_model=list[PaymentOut])
async def booking_payments(booking_id: uuid.UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    await _get_booking(db, booking_id, user)
    rows = (await db.execute(select(Payment).where(Payment.booking_id == booking_id).order_by(Payment.created_at.desc()))).scalars().all()
    return [_out(p) for p in rows]
