from fastapi import APIRouter

from app.api.v1 import (
    admin,
    auth,
    availability,
    barbers,
    bookings,
    client,
    notifications,
    payments,
    promo,
    reviews,
    salons,
    services,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(salons.router)
api_router.include_router(barbers.router)
api_router.include_router(services.router)
api_router.include_router(availability.router)
api_router.include_router(bookings.router)
api_router.include_router(reviews.router)
api_router.include_router(notifications.router)
api_router.include_router(admin.router)
api_router.include_router(payments.router)
api_router.include_router(client.router)
api_router.include_router(promo.router)
