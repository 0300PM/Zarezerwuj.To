import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, require_roles
from app.core.exceptions import NotFoundError
from app.db.session import get_db
from app.models.booking import Booking, BookingStatus
from app.models.notification import EmailLog, Notification
from app.models.salon import Salon
from app.models.user import User, UserRole
from app.schemas.common import Message
from app.schemas.salon import NotificationList, NotificationOut

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=NotificationList)
async def list_notifications(
    unread_only: bool = False,
    limit: int = Query(default=30, ge=1, le=100),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Notification).where(Notification.user_id == user.id).order_by(Notification.created_at.desc()).limit(limit)
    if unread_only:
        stmt = stmt.where(Notification.is_read.is_(False))
    rows = (await db.execute(stmt)).scalars().all()
    unread = (
        await db.execute(select(func.count()).select_from(Notification).where(Notification.user_id == user.id, Notification.is_read.is_(False)))
    ).scalar_one()
    return NotificationList(items=[NotificationOut.model_validate(n) for n in rows], unread=int(unread))


@router.post("/{notification_id}/read", response_model=Message)
async def mark_read(notification_id: uuid.UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    n = await db.get(Notification, notification_id)
    if not n or n.user_id != user.id:
        raise NotFoundError("Powiadomienie nie istnieje.")
    n.is_read = True
    await db.commit()
    return Message(detail="Oznaczono jako przeczytane.")


@router.post("/read-all", response_model=Message)
async def mark_all_read(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(Notification).where(Notification.user_id == user.id, Notification.is_read.is_(False)))).scalars().all()
    for n in rows:
        n.is_read = True
    await db.commit()
    return Message(detail="Wszystkie powiadomienia przeczytane.")


@router.post("/test-email", response_model=Message)
async def test_email(user: User = Depends(require_roles(UserRole.ADMIN)), db: AsyncSession = Depends(get_db)):
    from app.services.notification_service import NotificationService

    svc = NotificationService(db)
    await svc.send_email(user.email, "Test powiadomień", "To jest testowa wiadomość z platformy Zarezerwuj.To.")
    await db.commit()
    return Message(detail="Wysłano testowy e-mail (sprawdź dziennik email_logs).")
