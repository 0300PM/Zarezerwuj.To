import enum
import uuid
from typing import Optional

from sqlalchemy import Boolean, Enum, ForeignKey, Index, Integer, Numeric, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, GUID, TimestampMixin, uuid_pk


class ServiceCategory(str, enum.Enum):
    HAIRCUT = "strzyzenie"
    BEARD = "broda"
    SHAVE = "golenie"
    COLORING = "koloryzacja"
    STYLING = "stylizacja"
    CARE = "pielegnacja"
    OTHER = "inne"


class Service(Base, TimestampMixin):
    __tablename__ = "services"

    id: Mapped[uuid.UUID] = uuid_pk()
    salon_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("salons.id", ondelete="CASCADE"), index=True)
    category: Mapped[ServiceCategory] = mapped_column(
        Enum(ServiceCategory, name="service_category"), default=ServiceCategory.HAIRCUT, nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    price: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    buffer_minutes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_popular: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    salon = relationship("Salon", back_populates="services")
    barbers = relationship("ServiceBarber", back_populates="service", cascade="all, delete-orphan")


class ServiceBarber(Base):
    """Powiązanie usługi z pracownikami, którzy ją wykonują (brak wpisów = wszyscy)."""

    __tablename__ = "service_barbers"

    service_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("services.id", ondelete="CASCADE"), primary_key=True)
    employee_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("salon_employees.id", ondelete="CASCADE"), primary_key=True)

    service = relationship("Service", back_populates="barbers")
    employee = relationship("SalonEmployee")
