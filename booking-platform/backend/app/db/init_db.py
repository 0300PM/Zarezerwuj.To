"""Tworzenie tabel oraz (opcjonalnie) danych startowych.

Dla PostgreSQL używaj Alembic (`alembic upgrade head`). Funkcja `create_all` jest
przydatna w testach oraz w lokalnym rozwoju na SQLite.
"""
from datetime import time

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import hash_password
from app.db.base import Base
from app.db.session import engine
from app.models import (
    Salon,
    SalonEmployee,
    SalonPlan,
    SalonType,
    Service,
    ServiceCategory,
    User,
    UserRole,
    VerificationStatus,
    WorkingHours,
)


async def create_all() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def drop_all() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


async def seed(db: AsyncSession) -> None:
    from sqlalchemy import select

    existing = (await db.execute(select(User).where(User.email == "admin@zarezerwuj.to"))).scalar_one_or_none()
    if existing:
        return

    admin = User(
        email="admin@zarezerwuj.to",
        hashed_password=hash_password("Admin123!"),
        full_name="Administrator",
        role=UserRole.ADMIN,
        email_verified=True,
        is_active=True,
    )
    db.add(admin)

    owner = User(
        email="salon@zarezerwuj.to",
        hashed_password=hash_password("Salon123!"),
        full_name="Marek Nowak",
        phone="+48 600 100 200",
        role=UserRole.BARBER,
        email_verified=True,
        is_active=True,
    )
    db.add(owner)
    await db.flush()

    salon = Salon(
        owner_id=owner.id,
        name="Studio Barbera Złota Brzytwa",
        slug="zlota-brzytwa",
        description="Nowoczesny barber shop w centrum Warszawy. Strzyżenie, broda, golenie brzytwą.",
        type=SalonType.BARBER,
        plan=SalonPlan.PREMIUM,
        phone="+48 22 123 45 67",
        email="kontakt@zlotabrzytwa.pl",
        street="ul. Marszałkowska 12",
        postal_code="00-001",
        city="Warszawa",
        voivodeship="mazowieckie",
        latitude=52.2297,
        longitude=21.0122,
        cover_image_url="https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1200&q=80",
        is_verified=True,
        verification_status=VerificationStatus.VERIFIED,
        is_active=True,
    )
    db.add(salon)
    await db.flush()

    employee = SalonEmployee(
        salon_id=salon.id,
        user_id=owner.id,
        full_name="Marek Nowak",
        title="Master Barber",
        bio="15 lat doświadczenia w strzyżeniu męskim i pielęgnacji brody.",
        is_owner=True,
    )
    db.add(employee)
    await db.flush()

    for weekday in range(6):  # pon-sob
        db.add(
            WorkingHours(
                employee_id=employee.id,
                weekday=weekday,
                start_time=time(9, 0),
                end_time=time(19, 0) if weekday < 5 else time(15, 0),
                break_start=time(13, 0) if weekday < 5 else None,
                break_end=time(14, 0) if weekday < 5 else None,
            )
        )
    db.add(WorkingHours(employee_id=employee.id, weekday=6, start_time=time(9, 0), end_time=time(19, 0), is_day_off=True))

    for name, cat, price, dur in [
        ("Strzyżenie włosów", ServiceCategory.HAIRCUT, 90, 45),
        ("Broda – modelowanie", ServiceCategory.BEARD, 60, 30),
        ("Golenie brzytwą", ServiceCategory.SHAVE, 70, 30),
        ("Strzyżenie + broda", ServiceCategory.HAIRCUT, 140, 60),
    ]:
        db.add(
            Service(
                salon_id=salon.id,
                name=name,
                category=cat,
                price=price,
                duration_minutes=dur,
                description="Profesjonalna usługa wykonywana przez doświadczonego barbera.",
            )
        )

    await db.commit()
    _ = settings
