import type {
  AvailabilityResponse,
  Booking,
  BookingStats,
  Employee,
  GalleryImage,
  Review,
  SalonCard,
  SalonDetail,
  SearchResponse,
  Service,
  Slot,
} from '@/types'

/**
 * Deterministyczne dane demonstracyjne – używane wyłącznie w trybie
 * VITE_USE_MOCKS=true (gdy backend jest niedostępny). W produkcji
 * wszystkie widoki czytają z REST API.
 */

export const MOCK_SALONS: SalonDetail[] = [
  {
    id: 'mock-salon-1',
    owner_id: 'mock-owner-1',
    name: 'Złota Brzytwa Barber',
    slug: 'zlota-brzytwa-barber',
    description:
      'Klasyczny barber shop w centrum Warszawy. Strzyżenia, broda, golenie brzytwą i gorący ręcznik. Od 2014 roku.',
    type: 'barber',
    phone: '+48 22 100 20 30',
    email: 'kontakt@zlotabrzytwa.pl',
    website: 'zlotabrzytwa.pl',
    street: 'ul. Nowy Świat 12',
    postal_code: '00-373',
    city: 'Warszawa',
    voivodeship: 'mazowieckie',
    latitude: 52.2336,
    longitude: 21.0186,
    cover_image_url: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1200&q=80',
    logo_url: null,
    plan: 'premium',
    requires_approval: false,
    online_payment_enabled: true,
    deposit_required: false,
    deposit_percent: 0,
    is_active: true,
    is_verified: true,
    verification_status: 'verified',
    is_promoted: true,
    rating_avg: 4.8,
    rating_count: 214,
    bookings_count: 1840,
    seat_count: 3,
    slot_step_minutes: 15,
    booking_horizon_days: 30,
    min_lead_minutes: 60,
    employees: [
      { id: 'mock-emp-1', full_name: 'Marek Nowak', title: 'Master Barber', avatar_url: null, rating_avg: 4.9, rating_count: 120, is_active: true },
      { id: 'mock-emp-2', full_name: 'Tomasz Zieliński', title: 'Barber', avatar_url: null, rating_avg: 4.7, rating_count: 78, is_active: true },
    ],
    services: [
      { id: 'mock-svc-1', name: 'Strzyżenie męskie', category: 'strzyzenie', price: 90, duration_minutes: 45 },
      { id: 'mock-svc-2', name: 'Broda – trymowanie', category: 'broda', price: 60, duration_minutes: 30 },
      { id: 'mock-svc-3', name: 'Golenie brzytwą', category: 'golenie', price: 110, duration_minutes: 45 },
      { id: 'mock-svc-4', name: 'Strzyżenie + broda', category: 'stylizacja', price: 140, duration_minutes: 70 },
    ],
    gallery: [
      { id: 'g1', url: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=800&q=80', caption: 'Strzyżenie męskie', sort_order: 0 },
      { id: 'g2', url: 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=800&q=80', caption: 'Broda', sort_order: 1 },
      { id: 'g3', url: 'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=800&q=80', caption: 'Wnętrze salonu', sort_order: 2 },
    ],
    is_favorite: false,
    created_at: '2024-03-11T09:00:00Z',
  },
  {
    id: 'mock-salon-2',
    owner_id: 'mock-owner-2',
    name: 'Studio Fryzur Anna',
    slug: 'studio-fryzur-anna',
    description:
      'Salon fryzjerski dla kobiet i mężczyzn. Koloryzacja, balayage, strzyżenia damskie i pielęgnacja włosów.',
    type: 'hairdresser',
    phone: '+48 22 200 40 50',
    email: 'salon@studioanna.pl',
    website: 'studioanna.pl',
    street: 'ul. Mokotowska 44',
    postal_code: '00-543',
    city: 'Warszawa',
    voivodeship: 'mazowieckie',
    latitude: 52.2238,
    longitude: 21.0219,
    cover_image_url: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1200&q=80',
    logo_url: null,
    plan: 'premium',
    requires_approval: true,
    online_payment_enabled: false,
    deposit_required: false,
    deposit_percent: 0,
    is_active: true,
    is_verified: true,
    verification_status: 'verified',
    is_promoted: false,
    rating_avg: 4.9,
    rating_count: 156,
    bookings_count: 1220,
    seat_count: 2,
    slot_step_minutes: 15,
    booking_horizon_days: 45,
    min_lead_minutes: 120,
    employees: [
      { id: 'mock-emp-3', full_name: 'Anna Kowalska', title: 'Stylistka', avatar_url: null, rating_avg: 4.9, rating_count: 96, is_active: true },
      { id: 'mock-emp-4', full_name: 'Julia Mazur', title: 'Kolorystka', avatar_url: null, rating_avg: 4.8, rating_count: 60, is_active: true },
    ],
    services: [
      { id: 'mock-svc-5', name: 'Strzyżenie damskie', category: 'strzyzenie', price: 120, duration_minutes: 60 },
      { id: 'mock-svc-6', name: 'Koloryzacja', category: 'koloryzacja', price: 260, duration_minutes: 120 },
      { id: 'mock-svc-7', name: 'Balayage', category: 'koloryzacja', price: 420, duration_minutes: 180 },
      { id: 'mock-svc-8', name: 'Pielęgnacja keratynowa', category: 'pielegnacja', price: 180, duration_minutes: 90 },
    ],
    gallery: [
      { id: 'g4', url: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80', caption: 'Balayage', sort_order: 0 },
      { id: 'g5', url: 'https://images.unsplash.com/photo-1512690459411-b9245aed614b?auto=format&fit=crop&w=800&q=80', caption: 'Koloryzacja', sort_order: 1 },
    ],
    is_favorite: false,
    created_at: '2024-06-02T10:00:00Z',
  },
  {
    id: 'mock-salon-3',
    owner_id: 'mock-owner-3',
    name: 'Krakowski Barber Room',
    slug: 'krakowski-barber-room',
    description: 'Barber shop w Krakowie z tradycyjnym goleniem i pielęgnacją brody.',
    type: 'barber',
    phone: '+48 12 300 40 50',
    email: 'hello@barberroom.pl',
    website: null,
    street: 'ul. Grodzka 28',
    postal_code: '31-006',
    city: 'Kraków',
    voivodeship: 'małopolskie',
    latitude: 50.0577,
    longitude: 19.9375,
    cover_image_url: 'https://images.unsplash.com/photo-1596728325488-58c87691e9af?auto=format&fit=crop&w=1200&q=80',
    logo_url: null,
    plan: 'free',
    requires_approval: false,
    online_payment_enabled: false,
    deposit_required: false,
    deposit_percent: 0,
    is_active: true,
    is_verified: true,
    verification_status: 'verified',
    is_promoted: false,
    rating_avg: 4.6,
    rating_count: 98,
    bookings_count: 640,
    seat_count: 2,
    slot_step_minutes: 15,
    booking_horizon_days: 30,
    min_lead_minutes: 60,
    employees: [
      { id: 'mock-emp-5', full_name: 'Piotr Lewandowski', title: 'Barber', avatar_url: null, rating_avg: 4.6, rating_count: 54, is_active: true },
    ],
    services: [
      { id: 'mock-svc-9', name: 'Strzyżenie męskie', category: 'strzyzenie', price: 80, duration_minutes: 45 },
      { id: 'mock-svc-10', name: 'Broda', category: 'broda', price: 55, duration_minutes: 30 },
    ],
    gallery: [],
    is_favorite: false,
    created_at: '2025-01-15T08:00:00Z',
  },
]

export const MOCK_SALON_CARDS: SalonCard[] = MOCK_SALONS.map((s) => ({
  id: s.id,
  slug: s.slug,
  name: s.name,
  type: s.type,
  city: s.city,
  street: s.street,
  rating_avg: s.rating_avg,
  rating_count: s.rating_count,
  price_min: Math.min(...s.services.map((x) => x.price)),
  price_max: Math.max(...s.services.map((x) => x.price)),
  cover_image_url: s.cover_image_url ?? null,
  is_verified: s.is_verified,
  is_promoted: s.is_promoted,
  plan: s.plan,
  barber_name: s.employees[0]?.full_name ?? null,
  next_available_at: new Date(Date.now() + 3600_000 * 26).toISOString(),
  distance_km: 1.8,
  employees_count: s.employees.length,
  services_count: s.services.length,
  bookings_count: s.bookings_count,
  latitude: s.latitude ?? null,
  longitude: s.longitude ?? null,
}))

export function mockSearch(params: Record<string, unknown>): SearchResponse {
  const city = String(params.city || '').toLowerCase()
  const category = String(params.service_category || '')
  const minRating = Number(params.min_rating || 0)
  const page = Number(params.page || 1)
  const size = Number(params.size || 9)

  let items = MOCK_SALON_CARDS.filter((s) => {
    if (city && !s.city.toLowerCase().includes(city) && !s.street.toLowerCase().includes(city)) return false
    if (minRating && s.rating_avg < minRating) return false
    if (category) {
      const detail = MOCK_SALONS.find((d) => d.id === s.id)
      if (!detail?.services.some((x) => x.category === category)) return false
    }
    return true
  })

  const sort = String(params.sort || 'rating')
  items = [...items].sort((a, b) => {
    if (sort === 'price_asc') return (a.price_min ?? 0) - (b.price_min ?? 0)
    if (sort === 'price_desc') return (b.price_max ?? 0) - (a.price_max ?? 0)
    if (sort === 'popular') return b.bookings_count - a.bookings_count
    return b.rating_avg - a.rating_avg
  })

  const start = (page - 1) * size
  return { items: items.slice(start, start + size), total: items.length, page, size, pages: Math.max(1, Math.ceil(items.length / size)) }
}

export function mockSlots(salonId: string, serviceId: string, date: string, employeeId?: string): AvailabilityResponse {
  const salon = MOCK_SALONS.find((s) => s.id === salonId) ?? MOCK_SALONS[0]
  const service = salon.services.find((s) => s.id === serviceId) ?? salon.services[0]
  const employees = salon.employees.filter((e) => !employeeId || e.id === employeeId)
  const slots: Slot[] = []

  const base = new Date(`${date}T09:00:00`)
  for (let i = 0; i < 16; i++) {
    if (i % 3 === 2) continue // symulacja zajętych godzin
    const start = new Date(base.getTime() + i * 30 * 60000)
    const emp = employees[i % employees.length]
    if (!emp) continue
    const end = new Date(start.getTime() + service.duration_minutes * 60000)
    slots.push({
      start_at: start.toISOString(),
      end_at: end.toISOString(),
      employee_id: emp.id,
      employee_name: emp.full_name,
    })
  }

  return {
    date,
    service_id: service.id,
    employee_id: employeeId ?? null,
    slots,
    next_available: slots[0] ?? null,
  }
}

export const MOCK_REVIEWS: Review[] = [
  {
    id: 'mock-rev-1',
    booking_id: 'mock-b-1',
    salon_id: 'mock-salon-1',
    employee_id: 'mock-emp-1',
    client_id: 'mock-client-1',
    rating: 5,
    comment: 'Najlepsze strzyżenie w mieście, obsługa na wysokim poziomie.',
    status: 'published',
    created_at: '2025-11-04T12:20:00Z',
    client_name: 'Bartosz K.',
    service_name: 'Strzyżenie męskie',
  },
  {
    id: 'mock-rev-2',
    booking_id: 'mock-b-2',
    salon_id: 'mock-salon-2',
    employee_id: 'mock-emp-3',
    client_id: 'mock-client-2',
    rating: 5,
    comment: 'Balayage wyszedł idealnie, wrócę na pewno.',
    status: 'published',
    created_at: '2025-11-18T15:10:00Z',
    client_name: 'Magdalena W.',
    service_name: 'Balayage',
  },
  {
    id: 'mock-rev-3',
    booking_id: 'mock-b-3',
    salon_id: 'mock-salon-3',
    employee_id: 'mock-emp-5',
    client_id: 'mock-client-3',
    rating: 4,
    comment: 'Solidnie i bez czekania.',
    status: 'published',
    created_at: '2025-12-01T09:40:00Z',
    client_name: 'Krzysztof S.',
    service_name: 'Broda',
  },
]

export const MOCK_BOOKINGS: Booking[] = [
  {
    id: 'mock-booking-1',
    salon_id: 'mock-salon-1',
    employee_id: 'mock-emp-1',
    service_id: 'mock-svc-1',
    client_id: 'mock-client-1',
    client_name: 'Jan Kowalski',
    client_email: 'jan@example.com',
    client_phone: '+48 600 100 200',
    notes: null,
    start_at: new Date(Date.now() + 86400000 * 2).toISOString(),
    end_at: new Date(Date.now() + 86400000 * 2 + 2700000).toISOString(),
    duration_minutes: 45,
    price: 90,
    discount_amount: 0,
    promo_code: null,
    status: 'confirmed',
    payment_status: 'unpaid',
    payment_method: 'on_site',
    amount_paid: 0,
    source: 'online',
    created_at: new Date(Date.now() - 86400000).toISOString(),
    salon_name: 'Złota Brzytwa Barber',
    salon_address: 'ul. Nowy Świat 12, Warszawa',
    salon_phone: '+48 22 100 20 30',
    service_name: 'Strzyżenie męskie',
    employee_name: 'Marek Nowak',
    review_id: null,
  },
  {
    id: 'mock-booking-2',
    salon_id: 'mock-salon-2',
    employee_id: 'mock-emp-3',
    service_id: 'mock-svc-5',
    client_id: 'mock-client-1',
    client_name: 'Jan Kowalski',
    client_email: 'jan@example.com',
    client_phone: '+48 600 100 200',
    notes: null,
    start_at: new Date(Date.now() - 86400000 * 12).toISOString(),
    end_at: new Date(Date.now() - 86400000 * 12 + 3600000).toISOString(),
    duration_minutes: 60,
    price: 120,
    discount_amount: 0,
    promo_code: null,
    status: 'completed',
    payment_status: 'paid',
    payment_method: 'on_site',
    amount_paid: 120,
    source: 'online',
    created_at: new Date(Date.now() - 86400000 * 14).toISOString(),
    salon_name: 'Studio Fryzur Anna',
    salon_address: 'ul. Mokotowska 44, Warszawa',
    salon_phone: '+48 22 200 40 50',
    service_name: 'Strzyżenie damskie',
    employee_name: 'Anna Kowalska',
    review_id: null,
  },
]

export const MOCK_STATS: BookingStats = {
  today_count: 6,
  upcoming_count: 24,
  week_count: 38,
  month_revenue: 12840,
  expected_revenue: 9600,
  new_clients: 7,
  total_clients: 214,
  top_services: [
    { service_id: 'mock-svc-1', name: 'Strzyżenie męskie', count: 96 },
    { service_id: 'mock-svc-4', name: 'Strzyżenie + broda', count: 54 },
    { service_id: 'mock-svc-2', name: 'Broda – trymowanie', count: 38 },
  ],
  completion_rate: 0.94,
  by_day: [
    { date: new Date().toISOString().slice(0, 10), count: 6 },
    { date: new Date(Date.now() + 86400000).toISOString().slice(0, 10), count: 8 },
    { date: new Date(Date.now() + 172800000).toISOString().slice(0, 10), count: 5 },
  ],
  by_status: { pending: 2, confirmed: 24, completed: 96, cancelled: 4, no_show: 1 },
}

export const MOCK_SERVICES: Service[] = MOCK_SALONS[0].services.map((s) => ({
  id: s.id,
  salon_id: 'mock-salon-1',
  category: s.category,
  name: s.name,
  description: null,
  price: s.price,
  duration_minutes: s.duration_minutes,
  buffer_minutes: 0,
  is_active: true,
  is_popular: true,
  sort_order: 0,
  employee_ids: ['mock-emp-1', 'mock-emp-2'],
}))

export const MOCK_EMPLOYEES: Employee[] = MOCK_SALONS[0].employees.map((e, i) => ({
  ...e,
  salon_id: 'mock-salon-1',
  bio: null,
  phone: null,
  color: '#D2A94A',
  is_owner: i === 0,
  sort_order: i,
  working_hours: [],
}))

export const MOCK_GALLERY: GalleryImage[] = MOCK_SALONS[0].gallery
