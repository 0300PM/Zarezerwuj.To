import enum
import uuid
from typing import List, Optional

from sqlalchemy import Boolean, Enum, Float, ForeignKey, Index, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, GUID, TimestampMixin, uuid_pk


class SalonType(str, enum.Enum):
    BARBER = "barber"
    HAIRDRESSER = "hairdresser"
    BEAUTY = "beauty"


class SalonPlan(str, enum.Enum):
    FREE = "free"
    PREMIUM = "premium"


class VerificationStatus(str, enum.Enum):
    PENDING = "pending"
    VERIFIED = "verified"
    REJECTED = "rejected"


class Salon(Base, TimestampMixin):
    __tablename__ = "salons"

    id: Mapped[uuid.UUID] = uuid_pk()
    owner_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    slug: Mapped[str] = mapped_column(String(180), unique=True, nullable=False, index=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    type: Mapped[SalonType] = mapped_column(Enum(SalonType, name="salon_type"), default=SalonType.BARBER, nullable=False, index=True)
    plan: Mapped[SalonPlan] = mapped_column(Enum(SalonPlan, name="salon_plan"), default=SalonPlan.FREE, nullable=False, index=True)

    phone: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    website: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    street: Mapped[str] = mapped_column(String(200), nullable=False)
    postal_code: Mapped[str] = mapped_column(String(16), nullable=False)
    city: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    voivodeship: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    latitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    longitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    cover_image_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    logo_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    requires_approval: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    online_payment_enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    deposit_required: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    deposit_percent: Mapped[int] = mapped_column(Integer, default=20, nullable=False)

    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    verification_status: Mapped[VerificationStatus] = mapped_column(
        Enum(VerificationStatus, name="verification_status"), default=VerificationStatus.PENDING, nullable=False
    )
    is_promoted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    rating_avg: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    rating_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    bookings_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    seat_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    slot_step_minutes: Mapped[int] = mapped_column(Integer, default=15, nullable=False)
    booking_horizon_days: Mapped[int] = mapped_column(Integer, default=60, nullable=False)
    min_lead_minutes: Mapped[int] = mapped_column(Integer, default=30, nullable=False)

    owner = relationship("User", back_populates="salons_owned", foreign_keys=[owner_id])
    employees = relationship("SalonEmployee", back_populates="salon", cascade="all, delete-orphan")
    services = relationship("Service", back_populates="salon", cascade="all, delete-orphan")
    bookings = relationship("Booking", back_populates="salon", cascade="all, delete-orphan")
    reviews = relationship("Review", back_populates="salon", cascade="all, delete-orphan")
    gallery = relationship("GalleryImage", back_populates="salon", cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_salons_city_type_active", "city", "type", "is_active"),
        Index("ix_salons_rating", "rating_avg"),
    )


class SalonEmployee(Base, TimestampMixin):
    """Pracownik salonu (fryzjer/barber). Może być powiązany z kontem użytkownika lub być wpisem ręcznym."""

    __tablename__ = "salon_employees"

    id: Mapped[uuid.UUID] = uuid_pk()
    salon_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("salons.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[Optional[uuid.UUID]] = mapped_column(GUID(), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    full_name: Mapped[str] = mapped_column(String(160), nullable=False)
    title: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    bio: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    avatar_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    phone: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    color: Mapped[str] = mapped_column(String(16), default="#B08D57", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_owner: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    rating_avg: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    rating_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    salon = relationship("Salon", back_populates="employees")
    user = relationship("User", foreign_keys=[user_id])
    working_hours = relationship("WorkingHours", back_populates="employee", cascade="all, delete-orphan")
    time_off = relationship("TimeOff", back_populates="employee", cascade="all, delete-orphan")
    bookings = relationship("Booking", back_populates="employee")

    __table_args__ = (
        UniqueConstraint("salon_id", "user_id", name="uq_employee_salon_user"),
        Index("ix_employees_salon_active", "salon_id", "is_active"),
    )
