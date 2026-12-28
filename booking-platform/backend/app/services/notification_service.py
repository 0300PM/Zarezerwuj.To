"""Powiadomienia: e-mail (SMTP lub console) i SMS (Twilio/SMSAPI lub console).

Wszystkie wysyłki trafiają do tabeli `email_logs`, dzięki czemu można je
weryfikować w testach oraz w panelu administratora.
"""
from __future__ import annotations

import smtplib
import uuid
from datetime import datetime
from email.message import EmailMessage
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.notification import EmailLog, Notification, NotificationType


class NotificationService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def _log(self, channel: str, recipient: str, subject: str, body: str,
                   booking_id: Optional[uuid.UUID] = None, status: str = "sent", error: Optional[str] = None):
        self.db.add(
            EmailLog(
                recipient=recipient,
                subject=subject,
                body=body,
                channel=channel,
                status=status,
                error=error,
                booking_id=booking_id,
            )
        )

    async def send_email(self, recipient: str, subject: str, body: str, booking_id: Optional[uuid.UUID] = None) -> None:
        if not recipient:
            return
        try:
            if settings.EMAIL_BACKEND == "smtp" and settings.SMTP_HOST:
                msg = EmailMessage()
                msg["From"] = settings.SMTP_FROM
                msg["To"] = recipient
                msg["Subject"] = subject
                msg.set_content(body)
                with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as smtp:
                    smtp.starttls()
                    if settings.SMTP_USER:
                        smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                    smtp.send_message(msg)
            await self._log("email", recipient, subject, body, booking_id)
        except Exception as exc:  # pragma: no cover - zależne od zewnętrznego SMTP
            await self._log("email", recipient, subject, body, booking_id, status="failed", error=str(exc))

    async def send_sms(self, phone: str, body: str, booking_id: Optional[uuid.UUID] = None) -> None:
        if not phone:
            return
        try:
            if settings.SMS_BACKEND == "twilio" and settings.TWILIO_ACCOUNT_SID:
                import httpx

                url = f"https://api.twilio.com/2010-04-01/Accounts/{settings.TWILIO_ACCOUNT_SID}/Messages.json"
                async with httpx.AsyncClient(timeout=10) as client:
                    await client.post(
                        url,
                        data={"To": phone, "From": settings.TWILIO_FROM_NUMBER, "Body": body},
                        auth=(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN),
                    )
            elif settings.SMS_BACKEND == "smsapi" and settings.SMSAPI_TOKEN:
                import httpx

                async with httpx.AsyncClient(timeout=10) as client:
                    await client.post(
                        "https://api.smsapi.pl/sms.do",
                        data={"to": phone, "message": body, "format": "json"},
                        headers={"Authorization": f"Bearer {settings.SMSAPI_TOKEN}"},
                    )
            await self._log("sms", phone, "SMS", body, booking_id)
        except Exception as exc:  # pragma: no cover
            await self._log("sms", phone, "SMS", body, booking_id, status="failed", error=str(exc))

    async def notify_user(
        self,
        user_id: uuid.UUID,
        type_: NotificationType,
        title: str,
        body: str,
        booking_id: Optional[uuid.UUID] = None,
    ) -> Notification:
        n = Notification(user_id=user_id, type=type_, title=title, body=body, booking_id=booking_id)
        self.db.add(n)
        return n

    async def booking_created(self, booking, salon_name: str, service_name: str, employee_name: str,
                              client_user_id: Optional[uuid.UUID], owner_user_id: Optional[uuid.UUID],
                              start_str: str) -> None:
        """Potwierdzenie dla klienta + powiadomienie dla fryzjera."""
        if client_user_id:
            await self.notify_user(
                client_user_id,
                NotificationType.BOOKING_CREATED,
                "Rezerwacja zapisana",
                f"Twoja wizyta w {salon_name} ({service_name} u {employee_name}) została zarezerwowana na {start_str}.",
                booking.id,
            )
        if owner_user_id:
            await self.notify_user(
                owner_user_id,
                NotificationType.NEW_BOOKING_FOR_SALON,
                "Nowa rezerwacja",
                f"Nowa rezerwacja: {booking.client_name} – {service_name} ({start_str}).",
                booking.id,
            )
        if booking.client_email:
            await self.send_email(
                booking.client_email,
                f"Potwierdzenie rezerwacji – {salon_name}",
                f"Dziękujemy za rezerwację!\n\nSalon: {salon_name}\nUsługa: {service_name}\nFryzjer: {employee_name}\n"
                f"Termin: {start_str}\n\nDo zobaczenia!",
                booking.id,
            )
        if booking.client_phone:
            await self.send_sms(
                booking.client_phone,
                f"Zarezerwowano wizytę w {salon_name} na {start_str}. Usługa: {service_name}.",
                booking.id,
            )

    async def booking_cancelled(self, booking, salon_name: str, start_str: str, by_salon: bool = False) -> None:
        if booking.client_id:
            await self.notify_user(
                booking.client_id,
                NotificationType.BOOKING_CANCELLED,
                "Rezerwacja anulowana",
                f"Twoja wizyta w {salon_name} zaplanowana na {start_str} została anulowana.",
                booking.id,
            )
        if booking.client_email:
            await self.send_email(
                booking.client_email,
                f"Anulowanie rezerwacji – {salon_name}",
                f"Twoja wizyta zaplanowana na {start_str} w {salon_name} została anulowana.",
                booking.id,
            )

    async def booking_rescheduled(self, booking, salon_name: str, old_str: str, new_str: str) -> None:
        if booking.client_id:
            await self.notify_user(
                booking.client_id,
                NotificationType.BOOKING_RESCHEDULED,
                "Zmiana terminu wizyty",
                f"Termin wizyty w {salon_name} został zmieniony z {old_str} na {new_str}.",
                booking.id,
            )
        if booking.client_email:
            await self.send_email(
                booking.client_email,
                f"Zmiana terminu rezerwacji – {salon_name}",
                f"Termin Twojej wizyty został zmieniony z {old_str} na {new_str}.",
                booking.id,
            )

    async def booking_reminder(self, booking, salon_name: str, start_str: str) -> None:
        if booking.client_id:
            await self.notify_user(
                booking.client_id,
                NotificationType.BOOKING_REMINDER,
                "Przypomnienie o wizycie",
                f"Przypominamy o wizycie w {salon_name} jutro o {start_str}.",
                booking.id,
            )
        if booking.client_email:
            await self.send_email(
                booking.client_email,
                f"Przypomnienie o wizycie – {salon_name}",
                f"Przypominamy o Twojej wizycie w {salon_name} zaplanowanej na {start_str}.",
                booking.id,
            )
        if booking.client_phone:
            await self.send_sms(booking.client_phone, f"Przypomnienie: wizyta w {salon_name} – {start_str}.", booking.id)

    async def booking_confirmed(self, booking, salon_name: str, start_str: str) -> None:
        if booking.client_id:
            await self.notify_user(
                booking.client_id,
                NotificationType.BOOKING_CONFIRMED,
                "Rezerwacja potwierdzona",
                f"Salon {salon_name} potwierdził Twoją wizytę na {start_str}.",
                booking.id,
            )
        if booking.client_email:
            await self.send_email(
                booking.client_email,
                f"Rezerwacja potwierdzona – {salon_name}",
                f"Twoja wizyta w {salon_name} na {start_str} została potwierdzona.",
                booking.id,
            )
