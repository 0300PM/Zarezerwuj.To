import enum
import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import Boolean, Date, DateTime, Enum, ForeignKey, Index, Integer, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, GUID, TimestampMixin, uuid_pk


class Favorite(Base):
    __tablename__ = "favorites"

    user_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    salon_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("salons.id", ondelete="CASCADE"), primary_key=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)


class WaitlistEntry(Base):
    """Lista oczekujących na wolny termin."""

    __tablename__ = "waitlist"

    id: Mapped[uuid.UUID] = uuid_pk()
    salon_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("salons.id", ondelete="CASCADE"), index=True)
    service_id: Mapped[Optional[uuid.UUID]] = mapped_column(GUID(), ForeignKey("services.id", ondelete="SET NULL"), nullable=True)
    employee_id: Mapped[Optional[uuid.UUID]] = mapped_column(GUID(), ForeignKey("salon_employees.id", ondelete="SET NULL"), nullable=True)
    client_id: Mapped[Optional[uuid.UUID]] = mapped_column(GUID(), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    client_name: Mapped[str] = mapped_column(String(160), nullable=False)
    client_email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    client_phone: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    desired_date: Mapped[date] = mapped_column(Date, nullable=False)
    time_from: Mapped[Optional[str]] = mapped_column(String(5), nullable=True)
    time_to: Mapped[Optional[str]] = mapped_column(String(5), nullable=True)
    status: Mapped[str] = mapped_column(String(16), default="waiting", nullable=False)  # waiting | notified | booked | expired
    notified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)


class LoyaltyAccount(Base, TimestampMixin):
    __tablename__ = "loyalty_accounts"

    id: Mapped[uuid.UUID] = uuid_pk()
    user_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True)
    points: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    tier: Mapped[str] = mapped_column(String(16), default="bronze", nullable=False)  # bronze | silver | gold
    visits_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class LoyaltyTransaction(Base):
    __tablename__ = "loyalty_transactions"

    id: Mapped[uuid.UUID] = uuid_pk()
    account_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("loyalty_accounts.id", ondelete="CASCADE"), index=True)
    points: Mapped[int] = mapped_column(Integer, nullable=False)
    reason: Mapped[str] = mapped_column(String(200), nullable=False)
    booking_id: Mapped[Optional[uuid.UUID]] = mapped_column(GUID(), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)


class PromoCode(Base, TimestampMixin):
    __tablename__ = "promo_codes"

    id: Mapped[uuid.UUID] = uuid_pk()
    code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    salon_id: Mapped[Optional[uuid.UUID]] = mapped_column(GUID(), ForeignKey("salons.id", ondelete="CASCADE"), nullable=True, index=True)
    discount_type: Mapped[str] = mapped_column(String(16), default="percent", nullable=False)  # percent | fixed
    discount_value: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    valid_from: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    valid_until: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    max_uses: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    used_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class Payment(Base, TimestampMixin):
    __tablename__ = "payments"

    id: Mapped[uuid.UUID] = uuid_pk()
    booking_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("bookings.id", ondelete="CASCADE"), index=True)
    provider: Mapped[str] = mapped_column(String(24), default="stripe", nullable=False)  # stripe | p24 | blik | manual
    provider_payment_id: Mapped[Optional[str]] = mapped_column(String(200), nullable=True, index=True)
    amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="PLN", nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="pending", nullable=False)  # pending | succeeded | failed | refunded
    checkout_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    paid_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    meta: Mapped[Optional[str]] = mapped_column(String(1000), nullable=True)


class GalleryImage(Base, TimestampMixin):
    __tablename__ = "gallery_images"

    id: Mapped[uuid.UUID] = uuid_pk()
    salon_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("salons.id", ondelete="CASCADE"), index=True)
    employee_id: Mapped[Optional[uuid.UUID]] = mapped_column(GUID(), ForeignKey("salon_employees.id", ondelete="SET NULL"), nullable=True)
    url: Mapped[str] = mapped_column(String(500), nullable=False)
    caption: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    salon = relationship("Salon", back_populates="gallery")
