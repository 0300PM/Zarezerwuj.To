import asyncio
import os
import uuid
from datetime import date, datetime, time, timedelta, timezone

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///./test.db")
os.environ.setdefault("SECRET_KEY", "test-secret-key-for-tests-32-chars-minimum")
os.environ.setdefault("EMAIL_BACKEND", "console")
os.environ.setdefault("SMS_BACKEND", "console")

from app.core.security import hash_password  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.session import get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models.salon import Salon, SalonEmployee, SalonPlan, SalonType, VerificationStatus  # noqa: E402
from app.models.schedule import WorkingHours  # noqa: E402
from app.models.service import Service, ServiceCategory  # noqa: E402
from app.models.user import User, UserRole  # noqa: E402

TEST_DB = "sqlite+aiosqlite:///./test.db"
engine = create_async_engine(TEST_DB, connect_args={"check_same_thread": False})
TestingSession = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False, autoflush=False)


async def override_get_db():
    async with TestingSession() as session:
        yield session


app.dependency_overrides[get_db] = override_get_db


@pytest_asyncio.fixture(scope="function")
async def db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    async with TestingSession() as session:
        yield session
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture
async def client(db):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c


def tomorrow(days: int = 1) -> date:
    return (datetime.now(timezone.utc) + timedelta(days=days)).date()


async def make_user(db: AsyncSession, email: str, role: UserRole, password: str = "Password123!") -> User:
    user = User(
        email=email,
        hashed_password=hash_password(password),
        full_name=email.split("@")[0].title(),
        role=role,
        email_verified=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def login(client: AsyncClient, email: str, password: str = "Password123!") -> dict:
    resp = await client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    return resp.json()["tokens"]


def auth_header(tokens: dict) -> dict:
    return {"Authorization": f"Bearer {tokens['access_token']}"}


@pytest_asyncio.fixture
async def salon_fixture(db):
    """Salon barbera z jednym pracownikiem, usługą i godzinami pracy pon-nd 9-19."""
    owner = await make_user(db, "owner@test.pl", UserRole.BARBER)
    salon = Salon(
        owner_id=owner.id,
        name="Test Barber",
        slug="test-barber",
        type=SalonType.BARBER,
        plan=SalonPlan.PREMIUM,
        street="ul. Testowa 1",
        postal_code="00-001",
        city="Warszawa",
        is_verified=True,
        verification_status=VerificationStatus.VERIFIED,
        is_active=True,
        slot_step_minutes=30,
        min_lead_minutes=0,
    )
    db.add(salon)
    await db.flush()
    emp = SalonEmployee(salon_id=salon.id, user_id=owner.id, full_name="Marek Barber", is_owner=True)
    db.add(emp)
    await db.flush()
    for wd in range(7):
        db.add(
            WorkingHours(
                employee_id=emp.id,
                weekday=wd,
                start_time=time(9, 0),
                end_time=time(19, 0),
                break_start=time(13, 0),
                break_end=time(14, 0),
            )
        )
    svc = Service(
        salon_id=salon.id,
        name="Strzyżenie",
        category=ServiceCategory.HAIRCUT,
        price=100,
        duration_minutes=60,
    )
    db.add(svc)
    await db.commit()
    await db.refresh(salon)
    await db.refresh(emp)
    await db.refresh(svc)
    return {"owner": owner, "salon": salon, "employee": emp, "service": svc}
