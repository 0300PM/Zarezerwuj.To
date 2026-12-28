import enum
import uuid
from datetime import datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import DateTime, Enum, ForeignKey, Index, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, GUID, TimestampMixin, uuid_pk


class BookingStatus(str, enum.Enum):
    PENDING = "pending"          # oczekuje na zatwierdzenie salonu
    CONFIRMED = "confirmed"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    NO_SHOW = "no_show"


class PaymentStatus(str, enum.Enum):
    UNPAID = "unpaid"
    PENDING = "pending"
    PAID = "paid"
    REFUNDED = "refunded"
    DEPOSIT = "deposit"


class PaymentMethod(str, enum.Enum):
    ON_SITE = "on_site"
    ONLINE = "online"
    DEPOSIT = "deposit"


class Booking(Base, TimestampMixin):
    __tablename__ = "bookings"

    id: Mapped[uuid.UUID] = uuid_pk()
    salon_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("salons.id", ondelete="CASCADE"), index=True)
    employee_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("salon_employees.id", ondelete="RESTRICT"), index=True)
    service_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("services.id", ondelete="RESTRICT"), index=True)
    client_id: Mapped[Optional[uuid.UUID]] = mapped_column(GUID(), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)

    # dane kontaktowe zapisane w chwili rezerwacji (gość lub klient)
    client_name: Mapped[str] = mapped_column(String(160), nullable=False)
    client_email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    client_phone: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    discount_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=0, nullable=False)
    promo_code: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    status: Mapped[BookingStatus] = mapped_column(
        Enum(BookingStatus, name="booking_status"), default=BookingStatus.CONFIRMED, nullable=False, index=True
    )
    payment_status: Mapped[PaymentStatus] = mapped_column(
        Enum(PaymentStatus, name="payment_status"), default=PaymentStatus.UNPAID, nullable=False
    )
    payment_method: Mapped[PaymentMethod] = mapped_column(
        Enum(PaymentMethod, name="payment_method"), default=PaymentMethod.ON_SITE, nullable=False
    )
    amount_paid: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=0, nullable=False)

    created_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(GUID(), nullable=True)
    cancelled_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    cancel_reason: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    reminder_sent_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    rescheduled_from: Mapped[Optional[uuid.UUID]] = mapped_column(GUID(), nullable=True)
    source: Mapped[str] = mapped_column(String(32), default="online", nullable=False)  # online | manual | phone

    salon = relationship("Salon", back_populates="bookings")
    employee = relationship("SalonEmployee", back_populates="bookings")
    service = relationship("Service")
    client = relationship("User", back_populates="bookings", foreign_keys=[client_id])
    review = relationship("Review", back_populates="booking", uselist=False, cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_bookings_employee_start", "employee_id", "start_at"),
        Index("ix_bookings_salon_start", "salon_id", "start_at"),
        Index("ix_bookings_client_start", "client_id", "start_at"),
        Index("ix_bookings_status_start", "status", "start_at"),
    )
