from datetime import date, datetime, time, timedelta, timezone

import pytest

from tests.conftest import auth_header, login, make_user, tomorrow
from app.models.booking import Booking, BookingStatus
from app.models.user import UserRole


def dt_at(day: date, hour: int, minute: int = 0) -> str:
    return datetime.combine(day, time(hour, minute), tzinfo=timezone.utc).isoformat()


@pytest.mark.asyncio
async def test_register_login_and_me(client, db):
    r = await client.post(
        "/api/v1/auth/register",
        json={"email": "jan@test.pl", "password": "Password123!", "full_name": "Jan Kowalski", "accept_terms": True},
    )
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["user"]["email"] == "jan@test.pl"
    assert body["tokens"]["access_token"]

    # duplikat
    r2 = await client.post(
        "/api/v1/auth/register",
        json={"email": "jan@test.pl", "password": "Password123!", "full_name": "Jan Kowalski", "accept_terms": True},
    )
    assert r2.status_code == 409

    tokens = await login(client, "jan@test.pl")
    me = await client.get("/api/v1/auth/me", headers=auth_header(tokens))
    assert me.status_code == 200
    assert me.json()["role"] == "client"


@pytest.mark.asyncio
async def test_availability_respects_working_hours_and_breaks(client, db, salon_fixture):
    salon = salon_fixture["salon"]
    svc = salon_fixture["service"]
    day = tomorrow(1)
    r = await client.get(f"/api/v1/availability/{salon.id}", params={"service_id": svc.id, "date": day.isoformat()})
    assert r.status_code == 200, r.text
    slots = r.json()["slots"]
    starts = [s["start_at"][11:16] for s in slots]
    assert "09:00" in starts
    assert "13:00" not in starts  # przerwa 13-14
    assert "14:00" in starts
    assert all("19:00" > t for t in starts)


@pytest.mark.asyncio
async def test_booking_blocks_slot_and_prevents_double_booking(client, db, salon_fixture):
    salon, svc, emp = salon_fixture["salon"], salon_fixture["service"], salon_fixture["employee"]
    day = tomorrow(1)
    payload = {
        "salon_id": str(salon.id),
        "service_id": str(svc.id),
        "employee_id": str(emp.id),
        "start_at": dt_at(day, 10),
        "client_name": "Jan Klient",
        "client_email": "jan@test.pl",
        "client_phone": "+48500100200",
        "payment_method": "on_site",
    }
    r = await client.post("/api/v1/bookings", json=payload)
    assert r.status_code == 201, r.text
    booking = r.json()
    assert booking["status"] == "confirmed"
    assert float(booking["price"]) == 100.0

    # ta sama godzina -> 409
    r2 = await client.post("/api/v1/bookings", json=payload)
    assert r2.status_code == 409, r2.text
    assert r2.json()["code"] == "slot_unavailable"

    # slot zniknął z dostępności
    av = await client.get(f"/api/v1/availability/{salon.id}", params={"service_id": svc.id, "date": day.isoformat()})
    starts = [s["start_at"][11:16] for s in av.json()["slots"]]
    assert "10:00" not in starts

    # inna godzina nadal wolna
    payload["start_at"] = dt_at(day, 11)
    r3 = await client.post("/api/v1/bookings", json=payload)
    assert r3.status_code == 201


@pytest.mark.asyncio
async def test_booking_within_break_is_rejected(client, db, salon_fixture):
    salon, svc = salon_fixture["salon"], salon_fixture["service"]
    day = tomorrow(1)
    payload = {
        "salon_id": str(salon.id),
        "service_id": str(svc.id),
        "start_at": dt_at(day, 13),
        "client_name": "Jan Klient",
        "client_email": "jan@test.pl",
        "client_phone": "+48500100200",
        "payment_method": "on_site",
    }
    r = await client.post("/api/v1/bookings", json=payload)
    assert r.status_code == 409, r.text


@pytest.mark.asyncio
async def test_booking_outside_working_hours_rejected(client, db, salon_fixture):
    salon, svc = salon_fixture["salon"], salon_fixture["service"]
    day = tomorrow(1)
    payload = {
        "salon_id": str(salon.id),
        "service_id": str(svc.id),
        "start_at": dt_at(day, 20),
        "client_name": "Jan Klient",
        "client_email": "jan@test.pl",
        "client_phone": "+48500100200",
        "payment_method": "on_site",
    }
    r = await client.post("/api/v1/bookings", json=payload)
    assert r.status_code == 409


@pytest.mark.asyncio
async def test_client_can_cancel_and_reschedule(client, db, salon_fixture):
    salon, svc, emp = salon_fixture["salon"], salon_fixture["service"], salon_fixture["employee"]
    user = await make_user(db, "klient@test.pl", UserRole.CLIENT)
    tokens = await login(client, "klient@test.pl")
    day = tomorrow(1)
    payload = {
        "salon_id": str(salon.id),
        "service_id": str(svc.id),
        "employee_id": str(emp.id),
        "start_at": dt_at(day, 10),
        "client_name": "Klient Test",
        "client_email": "klient@test.pl",
        "client_phone": "+48500100200",
        "payment_method": "on_site",
    }
    r = await client.post("/api/v1/bookings", json=payload, headers=auth_header(tokens))
    assert r.status_code == 201, r.text
    bid = r.json()["id"]

    # zmiana terminu
    r2 = await client.post(
        f"/api/v1/bookings/{bid}/reschedule",
        json={"start_at": dt_at(day, 12)},
        headers=auth_header(tokens),
    )
    assert r2.status_code == 200, r2.text
    assert r2.json()["start_at"][11:16] == "12:00"

    # anulowanie
    r3 = await client.post(f"/api/v1/bookings/{bid}/cancel", headers=auth_header(tokens))
    assert r3.status_code == 200
    assert r3.json()["status"] == "cancelled"

    # ponowne anulowanie -> 409
    r4 = await client.post(f"/api/v1/bookings/{bid}/cancel", headers=auth_header(tokens))
    assert r4.status_code == 409


@pytest.mark.asyncio
async def test_other_client_cannot_cancel(client, db, salon_fixture):
    salon, svc, emp = salon_fixture["salon"], salon_fixture["service"], salon_fixture["employee"]
    await make_user(db, "a@test.pl", UserRole.CLIENT)
    await make_user(db, "b@test.pl", UserRole.CLIENT)
    ta = await login(client, "a@test.pl")
    tb = await login(client, "b@test.pl")
    day = tomorrow(1)
    r = await client.post(
        "/api/v1/bookings",
        json={
            "salon_id": str(salon.id),
            "service_id": str(svc.id),
            "start_at": dt_at(day, 10),
            "client_name": "Anna Klient",
            "client_email": "a@test.pl", "client_phone": "+48500100200",
            "payment_method": "on_site",
        },
        headers=auth_header(ta),
    )
    assert r.status_code == 201
    bid = r.json()["id"]
    r2 = await client.post(f"/api/v1/bookings/{bid}/cancel", headers=auth_header(tb))
    assert r2.status_code == 403


@pytest.mark.asyncio
async def test_salon_approval_mode(client, db, salon_fixture):
    salon, svc = salon_fixture["salon"], salon_fixture["service"]
    salon.requires_approval = True
    await db.commit()
    owner_tokens = await login(client, "owner@test.pl")
    day = tomorrow(1)
    r = await client.post(
        "/api/v1/bookings",
        json={
            "salon_id": str(salon.id),
            "service_id": str(svc.id),
            "start_at": dt_at(day, 10),
            "client_name": "Jan",
            "client_email": "jan@test.pl",
            "client_phone": "+48500100200",
            "payment_method": "on_site",
        },
    )
    assert r.status_code == 201
    assert r.json()["status"] == "pending"
    bid = r.json()["id"]
    r2 = await client.post(f"/api/v1/bookings/{bid}/confirm", headers=auth_header(owner_tokens))
    assert r2.status_code == 200
    assert r2.json()["status"] == "confirmed"


@pytest.mark.asyncio
async def test_search_and_filters(client, db, salon_fixture):
    salon = salon_fixture["salon"]
    r = await client.get("/api/v1/salons", params={"city": "warszawa"})
    assert r.status_code == 200
    data = r.json()
    assert data["total"] == 1
    assert data["items"][0]["name"] == "Test Barber"

    r2 = await client.get("/api/v1/salons", params={"city": "krakow"})
    assert r2.json()["total"] == 0

    r3 = await client.get("/api/v1/salons", params={"min_rating": 4.9})
    assert r3.json()["total"] == 0


@pytest.mark.asyncio
async def test_review_after_completed_booking(client, db, salon_fixture):
    salon, svc = salon_fixture["salon"], salon_fixture["service"]
    await make_user(db, "klient2@test.pl", UserRole.CLIENT)
    tokens = await login(client, "klient2@test.pl")
    owner_tokens = await login(client, "owner@test.pl")
    day = tomorrow(1)
    r = await client.post(
        "/api/v1/bookings",
        json={
            "salon_id": str(salon.id),
            "service_id": str(svc.id),
            "start_at": dt_at(day, 10),
            "client_name": "Klient",
            "client_email": "klient2@test.pl",
            "client_phone": "+48500100200",
            "payment_method": "on_site",
        },
        headers=auth_header(tokens),
    )
    bid = r.json()["id"]
    # oznaczenie jako zakończonej
    r2 = await client.patch(f"/api/v1/bookings/{bid}/status", json={"status": "completed"}, headers=auth_header(owner_tokens))
    assert r2.status_code == 200, r2.text

    r3 = await client.post("/api/v1/reviews", json={"booking_id": bid, "rating": 5, "comment": "Świetnie!"}, headers=auth_header(tokens))
    assert r3.status_code == 201, r3.text

    r4 = await client.get("/api/v1/salons", params={"city": "warszawa"})
    assert r4.json()["items"][0]["rating_avg"] == 5.0
    assert r4.json()["items"][0]["rating_count"] == 1


@pytest.mark.asyncio
async def test_admin_can_block_user(client, db):
    admin = await make_user(db, "admin@test.pl", UserRole.ADMIN)
    target = await make_user(db, "blocked@test.pl", UserRole.CLIENT)
    tokens = await login(client, "admin@test.pl")
    r = await client.post(f"/api/v1/admin/users/{target.id}/block", params={"reason": "spam"}, headers=auth_header(tokens))
    assert r.status_code == 200
    r2 = await client.post("/api/v1/auth/login", json={"email": "blocked@test.pl", "password": "Password123!"})
    assert r2.status_code == 401
