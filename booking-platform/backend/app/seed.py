"""Dane demonstracyjne (idempotentne).

Uruchomienie:  python -m app.seed
Tworzy: administratora, 6 salonów z pracownikami, usługami, godzinami pracy,
kilka rezerwacji, opinii i kont klienckich.

Konta:
  admin@zarezerwuj.to / Admin123!
  salon@zarezerwuj.to / Salon123!
  klient@zarezerwuj.to / Klient123!
"""
from __future__ import annotations

import asyncio
import random
from datetime import datetime, time, timedelta, timezone
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.db.init_db import create_all
from app.db.session import AsyncSessionLocal
from app.models.booking import Booking, BookingStatus, PaymentMethod, PaymentStatus
from app.models.engagement import Favorite, LoyaltyAccount, PromoCode
from app.models.review import Review, ReviewStatus
from app.models.salon import Salon, SalonEmployee, SalonPlan, SalonType, VerificationStatus
from app.models.schedule import WorkingHours
from app.models.service import Service, ServiceCategory
from app.models.user import User, UserRole

SALONS = [
    {
        "name": "Złota Brzytwa Barber",
        "type": SalonType.BARBER,
        "city": "Warszawa",
        "street": "ul. Marszałkowska 12",
        "postal": "00-001",
        "lat": 52.2297,
        "lng": 21.0122,
        "cover": "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1200&q=80",
        "desc": "Nowoczesny barber shop w centrum Warszawy. Strzyżenie męskie, broda, golenie brzytwą.",
        "employees": ["Marek Nowak", "Tomasz Zieliński"],
        "services": [
            ("Strzyżenie włosów", ServiceCategory.HAIRCUT, 90, 45),
            ("Broda – modelowanie", ServiceCategory.BEARD, 60, 30),
            ("Golenie brzytwą", ServiceCategory.SHAVE, 70, 30),
            ("Strzyżenie + broda", ServiceCategory.HAIRCUT, 140, 60),
        ],
    },
    {
        "name": "Studio Fryzur Elegance",
        "type": SalonType.HAIRDRESSER,
        "city": "Warszawa",
        "street": "ul. Nowy Świat 44",
        "postal": "00-373",
        "lat": 52.2297,
        "lng": 21.0200,
        "cover": "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1200&q=80",
        "desc": "Salon fryzjerski z 20-letnim doświadczeniem. Koloryzacja, strzyżenie damskie i męskie.",
        "employees": ["Anna Kowalska", "Katarzyna Wiśniewska"],
        "services": [
            ("Strzyżenie damskie", ServiceCategory.HAIRCUT, 150, 60),
            ("Koloryzacja", ServiceCategory.COLORING, 320, 120),
            ("Modelowanie", ServiceCategory.STYLING, 80, 30),
            ("Pielęgnacja", ServiceCategory.CARE, 120, 45),
        ],
    },
    {
        "name": "Klasyk Barbershop",
        "type": SalonType.BARBER,
        "city": "Kraków",
        "street": "ul. Floriańska 22",
        "postal": "31-021",
        "lat": 50.0647,
        "lng": 19.9450,
        "cover": "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=1200&q=80",
        "desc": "Tradycyjny barbershop w sercu Krakowa. Precyzyjne strzyżenie, pielęgnacja brody.",
        "employees": ["Piotr Lewandowski", "Jakub Szymański"],
        "services": [
            ("Strzyżenie włosów", ServiceCategory.HAIRCUT, 80, 40),
            ("Broda", ServiceCategory.BEARD, 55, 25),
            ("Komplet", ServiceCategory.HAIRCUT, 120, 60),
        ],
    },
    {
        "name": "Gentleman's Cut",
        "type": SalonType.BARBER,
        "city": "Kraków",
        "street": "ul. Grodzka 10",
        "postal": "31-006",
        "lat": 50.0576,
        "lng": 19.9370,
        "cover": "https://images.unsplash.com/photo-1512690459411-b9245aed614b?auto=format&fit=crop&w=1200&q=80",
        "desc": "Barber shop dla panów, którzy cenią klasykę i nowoczesne fryzury.",
        "employees": ["Michał Dąbrowski"],
        "services": [
            ("Strzyżenie", ServiceCategory.HAIRCUT, 85, 45),
            ("Golenie", ServiceCategory.SHAVE, 65, 30),
        ],
    },
    {
        "name": "Hair Factory Wrocław",
        "type": SalonType.HAIRDRESSER,
        "city": "Wrocław",
        "street": "ul. Świdnicka 5",
        "postal": "50-066",
        "lat": 51.1079,
        "lng": 17.0385,
        "cover": "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=1200&q=80",
        "desc": "Nowoczesny salon fryzjerski w centrum Wrocławia.",
        "employees": ["Monika Król", "Bartosz Michalski"],
        "services": [
            ("Strzyżenie męskie", ServiceCategory.HAIRCUT, 70, 40),
            ("Strzyżenie damskie", ServiceCategory.HAIRCUT, 130, 60),
            ("Koloryzacja", ServiceCategory.COLORING, 280, 120),
        ],
    },
    {
        "name": "Browar Barbers",
        "type": SalonType.BARBER,
        "city": "Poznań",
        "street": "ul. Półwiejska 8",
        "postal": "61-888",
        "lat": 52.4064,
        "lng": 16.9252,
        "cover": "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1200&q=80",
        "desc": "Barber shop w klimacie industrialnym. Strzyżenie i broda w najlepszym wydaniu.",
        "employees": ["Kamil Wójcik", "Adam Kaczmarek"],
        "services": [
            ("Strzyżenie", ServiceCategory.HAIRCUT, 75, 40),
            ("Broda", ServiceCategory.BEARD, 50, 25),
            ("Strzyżenie + broda", ServiceCategory.HAIRCUT, 110, 60),
        ],
    },
]

CLIENTS = [
    ("klient@zarezerwuj.to", "Jan Klient", "+48 600 100 100"),
    ("anna@example.com", "Anna Nowak", "+48 601 200 300"),
    ("robert@example.com", "Robert Wiśniewski", "+48 602 300 400"),
]


def _slug(name: str) -> str:
    from app.services.salon_service import slugify

    return slugify(name)


async def seed(db: AsyncSession) -> None:
    existing = (await db.execute(select(User).where(User.email == "admin@zarezerwuj.to"))).scalar_one_or_none()
    if existing:
        print("Dane już istnieją – pomijam seed.")
        return

    admin = User(email="admin@zarezerwuj.to", hashed_password=hash_password("Admin123!"), full_name="Administrator", role=UserRole.ADMIN, email_verified=True)
    db.add(admin)

    owner = User(email="salon@zarezerwuj.to", hashed_password=hash_password("Salon123!"), full_name="Marek Nowak", phone="+48 600 100 200", role=UserRole.BARBER, email_verified=True)
    db.add(owner)

    clients: list[User] = []
    for email, name, phone in CLIENTS:
        c = User(email=email, hashed_password=hash_password("Klient123!" if email.startswith("klient") else "Klient123!"), full_name=name, phone=phone, role=UserRole.CLIENT, email_verified=True)
        db.add(c)
        clients.append(c)

    await db.flush()

    created_salons: list[tuple[Salon, list[SalonEmployee], list[Service]]] = []
    for idx, spec in enumerate(SALONS):
        salon_owner = owner if idx == 0 else None
        if salon_owner is None:
            salon_owner = User(
                email=f"owner{idx}@zarezerwuj.to",
                hashed_password=hash_password("Salon123!"),
                full_name=spec["employees"][0],
                phone=f"+48 600 200 {100+idx}",
                role=UserRole.BARBER,
                email_verified=True,
            )
            db.add(salon_owner)
            await db.flush()
        salon = Salon(
            owner_id=salon_owner.id,
            name=spec["name"],
            slug=_slug(spec["name"]),
            description=spec["desc"],
            type=spec["type"],
            plan=SalonPlan.PREMIUM if idx < 2 else SalonPlan.FREE,
            phone=f"+48 22 100 {10+idx}",
            email=f"kontakt@{_slug(spec['name'])}.pl",
            street=spec["street"],
            postal_code=spec["postal"],
            city=spec["city"],
            latitude=spec["lat"],
            longitude=spec["lng"],
            cover_image_url=spec["cover"],
            is_verified=True,
            verification_status=VerificationStatus.VERIFIED,
            is_active=True,
            slot_step_minutes=15,
            bookings_count=random.randint(50, 300),
            rating_avg=round(random.uniform(4.2, 4.9), 2),
            rating_count=random.randint(8, 90),
        )
        db.add(salon)
        await db.flush()
        salon_owner.salon_id = salon.id

        employees: list[SalonEmployee] = []
        for e_i, emp_name in enumerate(spec["employees"]):
            emp = SalonEmployee(
                salon_id=salon.id,
                user_id=salon_owner.id if (e_i == 0 and idx == 0) else None,
                full_name=emp_name,
                title="Master Barber" if spec["type"] == SalonType.BARBER else "Stylista",
                bio=f"Profesjonalista z pasją do fryzjerstwa. {emp_name} zadba o Twój wygląd.",
                is_owner=(e_i == 0),
                sort_order=e_i,
                rating_avg=round(random.uniform(4.3, 5.0), 2),
                rating_count=random.randint(5, 60),
            )
            db.add(emp)
            await db.flush()
            employees.append(emp)
            for wd in range(7):
                day_off = wd == 6
                db.add(
                    WorkingHours(
                        employee_id=emp.id,
                        weekday=wd,
                        start_time=time(9, 0),
                        end_time=time(19, 0) if wd < 5 else time(15, 0),
                        break_start=time(13, 0) if wd < 5 else None,
                        break_end=time(14, 0) if wd < 5 else None,
                        is_day_off=day_off,
                    )
                )
        services: list[Service] = []
        for s_i, (name, cat, price, dur) in enumerate(spec["services"]):
            svc = Service(
                salon_id=salon.id,
                name=name,
                category=cat,
                description=f"{name} – profesjonalna usługa w salonie {spec['name']}.",
                price=Decimal(price),
                duration_minutes=dur,
                is_popular=(s_i == 0),
                sort_order=s_i,
            )
            db.add(svc)
            services.append(svc)
        await db.flush()
        created_salons.append((salon, employees, services))

    # Promo kody
    db.add(PromoCode(code="NOWY10", discount_type="percent", discount_value=Decimal(10), max_uses=100, is_active=True))
    db.add(PromoCode(code="WIOSNA20", salon_id=created_salons[0][0].id, discount_type="percent", discount_value=Decimal(20), max_uses=50, is_active=True))

    # Kilka rezerwacji (przeszłe – zakończone z opiniami, oraz nadchodzące)
    rng = random.Random(7)
    now = datetime.now(timezone.utc)
    for c_i, client in enumerate(clients):
        db.add(LoyaltyAccount(user_id=client.id, points=120 + c_i * 80, tier="bronze" if c_i == 0 else "silver", visits_count=2 + c_i))
        for s_i in range(2):
            salon, employees, services = created_salons[(c_i + s_i) % len(created_salons)]
            emp = employees[0]
            svc = services[0]
            past = now - timedelta(days=3 + c_i * 4 + s_i)
            past = past.replace(hour=10 + s_i, minute=0, second=0, microsecond=0)
            b = Booking(
                salon_id=salon.id,
                employee_id=emp.id,
                service_id=svc.id,
                client_id=client.id,
                client_name=client.full_name,
                client_email=client.email,
                client_phone=client.phone,
                start_at=past,
                end_at=past + timedelta(minutes=svc.duration_minutes),
                duration_minutes=svc.duration_minutes,
                price=svc.price,
                status=BookingStatus.COMPLETED,
                payment_status=PaymentStatus.PAID,
                payment_method=PaymentMethod.ON_SITE,
                amount_paid=svc.price,
                source="online",
            )
            db.add(b)
            await db.flush()
            if s_i == 0:
                rating = rng.choice([4, 5, 5, 5])
                db.add(
                    Review(
                        booking_id=b.id,
                        salon_id=salon.id,
                        employee_id=emp.id,
                        client_id=client.id,
                        rating=rating,
                        comment=rng.choice(
                            [
                                "Świetna obsługa, na pewno wrócę!",
                                "Profesjonalizm i przyjazna atmosfera.",
                                "Bardzo dobry efekt, polecam.",
                                "Szybko, sprawnie i dokładnie.",
                            ]
                        ),
                        status=ReviewStatus.PUBLISHED,
                    )
                )
        # nadchodząca rezerwacja
        salon, employees, services = created_salons[c_i % len(created_salons)]
        emp = employees[0]
        svc = services[0]
        fut = (now + timedelta(days=2 + c_i)).replace(hour=11 + c_i, minute=0, second=0, microsecond=0)
        db.add(
            Booking(
                salon_id=salon.id,
                employee_id=emp.id,
                service_id=svc.id,
                client_id=client.id,
                client_name=client.full_name,
                client_email=client.email,
                client_phone=client.phone,
                start_at=fut,
                end_at=fut + timedelta(minutes=svc.duration_minutes),
                duration_minutes=svc.duration_minutes,
                price=svc.price,
                status=BookingStatus.CONFIRMED,
                payment_status=PaymentStatus.UNPAID,
                payment_method=PaymentMethod.ON_SITE,
                source="online",
            )
        )

    db.add(Favorite(user_id=clients[0].id, salon_id=created_salons[0][0].id))
    db.add(Favorite(user_id=clients[0].id, salon_id=created_salons[2][0].id))

    await db.commit()
    print("Seed zakończony: 6 salonów, 3 klientów, admin, właściciel salonu.")


async def main() -> None:
    await create_all()
    async with AsyncSessionLocal() as db:
        await seed(db)


if __name__ == "__main__":
    asyncio.run(main())
