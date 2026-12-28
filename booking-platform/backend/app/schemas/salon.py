import uuid
from datetime import date, datetime, time
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.models.salon import SalonPlan, SalonType, VerificationStatus
from app.models.service import ServiceCategory


# ---------- Salon ----------
class SalonBase(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    description: Optional[str] = None
    type: SalonType = SalonType.BARBER
    phone: Optional[str] = Field(default=None, max_length=32)
    email: Optional[str] = Field(default=None, max_length=255)
    website: Optional[str] = Field(default=None, max_length=255)
    street: str = Field(min_length=2, max_length=200)
    postal_code: str = Field(min_length=3, max_length=16)
    city: str = Field(min_length=2, max_length=120)
    voivodeship: Optional[str] = Field(default=None, max_length=80)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    cover_image_url: Optional[str] = Field(default=None, max_length=500)


class SalonCreate(SalonBase):
    pass


class SalonUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=160)
    description: Optional[str] = None
    type: Optional[SalonType] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    website: Optional[str] = None
    street: Optional[str] = None
    postal_code: Optional[str] = None
    city: Optional[str] = None
    voivodeship: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    cover_image_url: Optional[str] = None
    logo_url: Optional[str] = None
    requires_approval: Optional[bool] = None
    online_payment_enabled: Optional[bool] = None
    deposit_required: Optional[bool] = None
    deposit_percent: Optional[int] = Field(default=None, ge=0, le=100)
    is_active: Optional[bool] = None
    seat_count: Optional[int] = Field(default=None, ge=1, le=50)
    slot_step_minutes: Optional[int] = Field(default=None, ge=5, le=120)
    booking_horizon_days: Optional[int] = Field(default=None, ge=1, le=365)
    min_lead_minutes: Optional[int] = Field(default=None, ge=0, le=10080)


class SalonOut(SalonBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    owner_id: uuid.UUID
    slug: str
    logo_url: Optional[str] = None
    plan: SalonPlan
    requires_approval: bool
    online_payment_enabled: bool
    deposit_required: bool
    deposit_percent: int
    is_active: bool
    is_verified: bool
    verification_status: VerificationStatus
    is_promoted: bool
    rating_avg: float
    rating_count: int
    bookings_count: int
    seat_count: int
    slot_step_minutes: int
    booking_horizon_days: int
    min_lead_minutes: int
    created_at: datetime


class EmployeeBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    title: Optional[str] = None
    avatar_url: Optional[str] = None
    rating_avg: float = 0.0
    rating_count: int = 0
    is_active: bool = True


class ServiceBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    category: ServiceCategory
    price: float
    duration_minutes: int


class SalonCard(BaseModel):
    """Karta wyniku wyszukiwarki."""

    id: uuid.UUID
    slug: str
    name: str
    type: SalonType
    city: str
    street: str
    rating_avg: float
    rating_count: int
    price_min: Optional[float] = None
    price_max: Optional[float] = None
    cover_image_url: Optional[str] = None
    is_verified: bool = False
    is_promoted: bool = False
    plan: SalonPlan = SalonPlan.FREE
    barber_name: Optional[str] = None
    next_available_at: Optional[datetime] = None
    distance_km: Optional[float] = None
    employees_count: int = 0
    services_count: int = 0
    bookings_count: int = 0
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class SalonDetail(SalonOut):
    """Szczegóły salonu – listy budowane jawnie w endpointcie (bez lazy-load ORM)."""

    employees: List[EmployeeBrief] = Field(default_factory=list)
    services: List[ServiceBrief] = Field(default_factory=list)
    gallery: List["GalleryImageOut"] = Field(default_factory=list)
    is_favorite: bool = False
    working_hours_summary: Optional[str] = None


class SearchResponse(BaseModel):
    items: List[SalonCard]
    total: int
    page: int
    size: int
    pages: int


# ---------- Pracownicy ----------
class EmployeeCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=160)
    title: Optional[str] = Field(default=None, max_length=120)
    bio: Optional[str] = None
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    phone: Optional[str] = Field(default=None, max_length=32)
    color: str = Field(default="#B08D57", max_length=16)
    is_owner: bool = False


class EmployeeUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=160)
    title: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    phone: Optional[str] = None
    color: Optional[str] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None


class WorkingHourIn(BaseModel):
    weekday: int = Field(ge=0, le=6)
    start_time: time
    end_time: time
    break_start: Optional[time] = None
    break_end: Optional[time] = None
    is_day_off: bool = False

    @field_validator("end_time")
    @classmethod
    def check_range(cls, v: time, info):
        start = info.data.get("start_time")
        if start and v <= start:
            raise ValueError("end_time musi być późniejsze niż start_time")
        return v


class WorkingHourOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    weekday: int
    start_time: time
    end_time: time
    break_start: Optional[time] = None
    break_end: Optional[time] = None
    is_day_off: bool


class TimeOffCreate(BaseModel):
    start_date: date
    end_date: date
    reason: Optional[str] = Field(default=None, max_length=200)
    is_recurring: bool = False


class TimeOffOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    start_date: date
    end_date: date
    reason: Optional[str] = None
    is_recurring: bool


class TimeBlockCreate(BaseModel):
    start_at: datetime
    end_at: datetime
    reason: Optional[str] = Field(default=None, max_length=200)


class TimeBlockOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    start_at: datetime
    end_at: datetime
    reason: Optional[str] = None


class EmployeeOut(EmployeeBrief):
    model_config = ConfigDict(from_attributes=True)

    salon_id: uuid.UUID
    bio: Optional[str] = None
    phone: Optional[str] = None
    color: str
    is_owner: bool
    sort_order: int
    working_hours: List[WorkingHourOut] = []


# ---------- Usługi ----------
class ServiceCreate(BaseModel):
    category: ServiceCategory = ServiceCategory.HAIRCUT
    name: str = Field(min_length=2, max_length=160)
    description: Optional[str] = None
    price: float = Field(ge=0, le=100000)
    duration_minutes: int = Field(ge=5, le=600)
    buffer_minutes: int = Field(default=0, ge=0, le=120)
    is_popular: bool = False
    employee_ids: List[uuid.UUID] = []


class ServiceUpdate(BaseModel):
    category: Optional[ServiceCategory] = None
    name: Optional[str] = Field(default=None, min_length=2, max_length=160)
    description: Optional[str] = None
    price: Optional[float] = Field(default=None, ge=0, le=100000)
    duration_minutes: Optional[int] = Field(default=None, ge=5, le=600)
    buffer_minutes: Optional[int] = Field(default=None, ge=0, le=120)
    is_active: Optional[bool] = None
    is_popular: Optional[bool] = None
    sort_order: Optional[int] = None
    employee_ids: Optional[List[uuid.UUID]] = None


class ServiceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    salon_id: uuid.UUID
    category: ServiceCategory
    name: str
    description: Optional[str] = None
    price: float
    duration_minutes: int
    buffer_minutes: int
    is_active: bool
    is_popular: bool
    sort_order: int
    employee_ids: List[uuid.UUID] = []


class GalleryImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    url: str
    caption: Optional[str] = None
    sort_order: int = 0


class GalleryImageCreate(BaseModel):
    url: str = Field(max_length=500)
    caption: Optional[str] = Field(default=None, max_length=200)


# ---------- Dostępność ----------
class SlotOut(BaseModel):
    start_at: datetime
    end_at: datetime
    employee_id: uuid.UUID
    employee_name: str


class AvailabilityResponse(BaseModel):
    date: date
    service_id: uuid.UUID
    employee_id: Optional[uuid.UUID] = None
    slots: List[SlotOut]
    next_available: Optional[SlotOut] = None


class NextAvailableResponse(BaseModel):
    date: Optional[date] = None
    slots: List[SlotOut] = []


# ---------- Rezerwacje ----------
class BookingCreate(BaseModel):
    salon_id: uuid.UUID
    service_id: uuid.UUID
    employee_id: Optional[uuid.UUID] = None  # None = dowolny dostępny
    start_at: datetime
    client_name: str = Field(min_length=2, max_length=160)
    client_email: Optional[EmailStr] = None
    client_phone: Optional[str] = Field(default=None, max_length=32)
    notes: Optional[str] = Field(default=None, max_length=1000)
    payment_method: str = Field(default="on_site", pattern="^(on_site|online|deposit)$")
    promo_code: Optional[str] = Field(default=None, max_length=40)
    accept_terms: bool = True


class BookingReschedule(BaseModel):
    start_at: datetime
    employee_id: Optional[uuid.UUID] = None


class BookingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    salon_id: uuid.UUID
    employee_id: uuid.UUID
    service_id: uuid.UUID
    client_id: Optional[uuid.UUID] = None
    client_name: str
    client_email: Optional[str] = None
    client_phone: Optional[str] = None
    notes: Optional[str] = None
    start_at: datetime
    end_at: datetime
    duration_minutes: int
    price: float
    discount_amount: float
    promo_code: Optional[str] = None
    status: str
    payment_status: str
    payment_method: str
    amount_paid: float
    source: str
    created_at: datetime
    # pola rozszerzone
    salon_name: Optional[str] = None
    salon_address: Optional[str] = None
    salon_phone: Optional[str] = None
    service_name: Optional[str] = None
    employee_name: Optional[str] = None
    review_id: Optional[uuid.UUID] = None


class BookingManualCreate(BookingCreate):
    status: str = Field(default="confirmed", pattern="^(confirmed|pending)$")
    send_notifications: bool = False


class BookingStats(BaseModel):
    today_count: int
    upcoming_count: int
    week_count: int
    month_revenue: float
    expected_revenue: float
    new_clients: int
    total_clients: int
    top_services: List[dict]
    completion_rate: float = 0.0
    by_day: List[dict] = []
    by_status: dict = {}


# ---------- Opinie ----------
class ReviewCreate(BaseModel):
    booking_id: uuid.UUID
    rating: int = Field(ge=1, le=5)
    comment: Optional[str] = Field(default=None, max_length=2000)


class ReviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    booking_id: uuid.UUID
    salon_id: uuid.UUID
    employee_id: Optional[uuid.UUID] = None
    client_id: uuid.UUID
    rating: int
    comment: Optional[str] = None
    status: str
    created_at: datetime
    client_name: Optional[str] = None
    service_name: Optional[str] = None


class ReviewReportCreate(BaseModel):
    reason: str = Field(min_length=3, max_length=300)


# ---------- Powiadomienia ----------
class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    type: str
    title: str
    body: str
    booking_id: Optional[uuid.UUID] = None
    is_read: bool
    created_at: datetime


class NotificationList(BaseModel):
    items: List[NotificationOut]
    unread: int


# ---------- Płatności ----------
class PaymentInitRequest(BaseModel):
    booking_id: uuid.UUID
    provider: str = Field(default="stripe", pattern="^(stripe|p24|blik|manual)$")


class PaymentOut(BaseModel):
    id: uuid.UUID
    booking_id: uuid.UUID
    provider: str
    amount: float
    currency: str
    status: str
    checkout_url: Optional[str] = None
    paid_at: Optional[datetime] = None


# ---------- Zaangażowanie ----------
class WaitlistCreate(BaseModel):
    salon_id: uuid.UUID
    service_id: Optional[uuid.UUID] = None
    employee_id: Optional[uuid.UUID] = None
    client_name: str = Field(min_length=2, max_length=160)
    client_email: Optional[str] = None
    client_phone: Optional[str] = None
    desired_date: date
    time_from: Optional[str] = Field(default=None, max_length=5)
    time_to: Optional[str] = Field(default=None, max_length=5)


class PromoCodeCreate(BaseModel):
    code: str = Field(min_length=3, max_length=40)
    salon_id: Optional[uuid.UUID] = None
    discount_type: str = Field(default="percent", pattern="^(percent|fixed)$")
    discount_value: float = Field(gt=0)
    valid_from: Optional[datetime] = None
    valid_until: Optional[datetime] = None
    max_uses: Optional[int] = Field(default=None, ge=1)


class PromoCodeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    code: str
    salon_id: Optional[uuid.UUID] = None
    discount_type: str
    discount_value: float
    used_count: int
    max_uses: Optional[int] = None
    is_active: bool
    valid_from: Optional[datetime] = None
    valid_until: Optional[datetime] = None


class LoyaltyOut(BaseModel):
    points: int
    tier: str
    visits_count: int
    next_tier_points: int
    history: List[dict] = []


SalonDetail.model_rebuild()
