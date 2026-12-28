import enum
import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Index, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, GUID, TimestampMixin, uuid_pk


class ReviewStatus(str, enum.Enum):
    PUBLISHED = "published"
    HIDDEN = "hidden"
    FLAGGED = "flagged"


class Review(Base, TimestampMixin):
    """Opinia powiązana z zakończoną wizytą (weryfikowana)."""

    __tablename__ = "reviews"

    id: Mapped[uuid.UUID] = uuid_pk()
    booking_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("bookings.id", ondelete="CASCADE"), unique=True, index=True)
    salon_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("salons.id", ondelete="CASCADE"), index=True)
    employee_id: Mapped[Optional[uuid.UUID]] = mapped_column(GUID(), ForeignKey("salon_employees.id", ondelete="SET NULL"), nullable=True, index=True)
    client_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    rating: Mapped[int] = mapped_column(Integer, nullable=False)
    comment: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[ReviewStatus] = mapped_column(Enum(ReviewStatus, name="review_status"), default=ReviewStatus.PUBLISHED, nullable=False)

    booking = relationship("Booking", back_populates="review")
    salon = relationship("Salon", back_populates="reviews")
    employee = relationship("SalonEmployee")
    client = relationship("User", back_populates="reviews", foreign_keys=[client_id])

    __table_args__ = (Index("ix_reviews_salon_status", "salon_id", "status"),)


class ReviewReport(Base):
    """Zgłoszenie opinii do moderacji."""

    __tablename__ = "review_reports"

    id: Mapped[uuid.UUID] = uuid_pk()
    review_id: Mapped[uuid.UUID] = mapped_column(GUID(), ForeignKey("reviews.id", ondelete="CASCADE"), index=True)
    reporter_id: Mapped[Optional[uuid.UUID]] = mapped_column(GUID(), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    reason: Mapped[str] = mapped_column(String(300), nullable=False)
    is_resolved: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)
