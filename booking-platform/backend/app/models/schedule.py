import uuid
from datetime import date, datetime, time

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Index, Integer, String, Time, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, GUID, TimestampMixin, uuid_pk


class WorkingHours(Base):
    """Godziny pracy pracownika. weekday: 0 = poniedziałek ... 6 = niedziela."""

    __tablename__ = "working_hours"

    id: Mapped[uuid.UUID] = uuid_pk()
    employee_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("salon_employees.id", ondelete="CASCADE"), index=True)
    weekday: Mapped[int] = mapped_column(Integer, nullable=False)
    start_time: Mapped[time] = mapped_column(Time, nullable=False)
    end_time: Mapped[time] = mapped_column(Time, nullable=False)
    break_start: Mapped[time | None] = mapped_column(Time, nullable=True)
    break_end: Mapped[time | None] = mapped_column(Time, nullable=True)
    is_day_off: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    employee = relationship("SalonEmployee", back_populates="working_hours")

    __table_args__ = (UniqueConstraint("employee_id", "weekday", name="uq_working_hours_employee_weekday"),)


class TimeOff(Base):
    """Dni wolne / nieobecności (jednorazowe lub cykliczne co tydzień)."""

    __tablename__ = "time_off"

    id: Mapped[uuid.UUID] = uuid_pk()
    employee_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("salon_employees.id", ondelete="CASCADE"), index=True)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date] = mapped_column(Date, nullable=False)
    reason: Mapped[str | None] = mapped_column(String(200), nullable=True)
    is_recurring: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    employee = relationship("SalonEmployee", back_populates="time_off")

    __table_args__ = (Index("ix_time_off_employee_dates", "employee_id", "start_date", "end_date"),)


class TimeBlock(Base):
    """Ręczna blokada konkretnego przedziału czasowego (np. przerwa, sprawy prywatne)."""

    __tablename__ = "time_blocks"

    id: Mapped[uuid.UUID] = uuid_pk()
    employee_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("salon_employees.id", ondelete="CASCADE"), index=True)
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    reason: Mapped[str | None] = mapped_column(String(200), nullable=True)
    created_by: Mapped[uuid.UUID | None] = mapped_column(GUID(), nullable=True)

    __table_args__ = (Index("ix_time_blocks_employee_range", "employee_id", "start_at", "end_at"),)
