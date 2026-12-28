import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import {
  MOCK_BOOKINGS,
  MOCK_EMPLOYEES,
  MOCK_GALLERY,
  MOCK_REVIEWS,
  MOCK_SALON_CARDS,
  MOCK_SALONS,
  MOCK_SERVICES,
  MOCK_STATS,
  mockSearch,
  mockSlots,
} from '@/mocks'

/**
 * Adapter axios używany wyłącznie w trybie demonstracyjnym (VITE_USE_MOCKS=true).
 * Odpowiada w pełni lokalnie, bez sieci – dzięki temu podgląd działa także
 * wtedy, gdy backend nie jest uruchomiony.
 */

interface MockRequest {
  method: string
  url: string
  params: Record<string, any>
  body: any
}

const json = (data: unknown, status = 200): AxiosResponse => ({
  data,
  status,
  statusText: status === 200 ? 'OK' : 'Created',
  headers: {},
  config: {} as InternalAxiosRequestConfig,
})

function handle(req: MockRequest): AxiosResponse {
  const { method, url, params, body } = req
  const path = url.replace(/^\/api\/v1/, '')

  // ------------------------------------------------------------ AUTH
  if (path === '/auth/login' && method === 'post') {
    return json({
      user: {
        id: 'mock-user-1',
        email: body?.email || 'demo@zarezerwuj.to',
        full_name: 'Jan Kowalski',
        phone: '+48 600 100 200',
        role: 'client',
        is_active: true,
        is_blocked: false,
        email_verified: true,
      },
      tokens: { access_token: 'mock-token', refresh_token: 'mock-refresh', token_type: 'bearer', expires_in: 3600 },
    })
  }
  if (path === '/auth/me' && method === 'get') {
    return json({
      id: 'mock-user-1',
      email: 'demo@zarezerwuj.to',
      full_name: 'Jan Kowalski',
      phone: '+48 600 100 200',
      role: 'client',
      is_active: true,
      is_blocked: false,
      email_verified: true,
    })
  }

  // ---------------------------------------------------------- SALONS
  if (path === '/salons' && method === 'get') return json(mockSearch(params))
  if (path === '/salons/mine' && method === 'get') return json([MOCK_SALONS[0]])
  if (/^\/salons\/[^/]+$/.test(path) && method === 'get') {
    const id = path.split('/')[2]
    return json(MOCK_SALONS.find((s) => s.id === id) ?? MOCK_SALONS[0])
  }
  if (/^\/salons\/[^/]+\/gallery$/.test(path) && method === 'get') return json(MOCK_GALLERY)

  // --------------------------------------------------------- BARBERS
  if (path === '/barbers/top' && method === 'get') return json(MOCK_EMPLOYEES)
  if (path === '/barbers' && method === 'get') return json(MOCK_EMPLOYEES)
  if (/^\/barbers\/[^/]+$/.test(path) && method === 'get') {
    const id = path.split('/')[2]
    return json(MOCK_EMPLOYEES.find((e) => e.id === id) ?? MOCK_EMPLOYEES[0])
  }

  // -------------------------------------------------------- SERVICES
  if (path === '/services/popular' && method === 'get') return json(MOCK_SERVICES.slice(0, 6))
  if (path === '/services' && method === 'get') return json(MOCK_SERVICES)

  // ---------------------------------------------------- AVAILABILITY
  if (/^\/availability\/[^/]+\/next$/.test(path) && method === 'get') {
    const salonId = path.split('/')[2]
    const res = mockSlots(salonId, params.service_id, new Date().toISOString().slice(0, 10), params.employee_id)
    return json({ date: res.date, slots: res.slots.slice(0, params.limit || 5) })
  }
  if (/^\/availability\/[^/]+$/.test(path) && method === 'get') {
    const salonId = path.split('/')[2]
    return json(mockSlots(salonId, params.service_id, params.date, params.employee_id))
  }

  // -------------------------------------------------------- BOOKINGS
  if (path === '/bookings/my' && method === 'get') return json(MOCK_BOOKINGS)
  if (/^\/bookings\/salon\/[^/]+\/stats$/.test(path) && method === 'get') return json(MOCK_STATS)
  if (/^\/bookings\/salon\/[^/]+$/.test(path) && method === 'get') return json(MOCK_BOOKINGS)
  if (path === '/bookings' && method === 'post') {
    const created = {
      ...MOCK_BOOKINGS[0],
      id: `mock-booking-${Date.now()}`,
      start_at: body.start_at,
      end_at: new Date(new Date(body.start_at).getTime() + 45 * 60000).toISOString(),
      client_name: body.client_name,
      client_phone: body.client_phone,
      notes: body.notes,
      status: 'confirmed',
    }
    return json(created, 201)
  }

  // --------------------------------------------------------- REVIEWS
  if (path === '/reviews' && method === 'get') {
    const salonId = params.salon_id
    return json(salonId ? MOCK_REVIEWS.filter((r) => r.salon_id === salonId) : MOCK_REVIEWS)
  }

  // --------------------------------------------------- NOTIFICATIONS
  if (path === '/notifications' && method === 'get') {
    return json({
      items: [
        {
          id: 'mock-notif-1',
          type: 'booking_confirmed',
          title: 'Rezerwacja potwierdzona',
          body: 'Twoja wizyta w Złota Brzytwa Barber jest potwierdzona.',
          booking_id: 'mock-booking-1',
          is_read: false,
          created_at: new Date().toISOString(),
        },
      ],
      unread: 1,
    })
  }

  // ----------------------------------------------------- CLIENT/ADMIN
  if (path === '/client/favorites' && method === 'get') return json(MOCK_SALON_CARDS.slice(0, 2))
  if (path === '/client/loyalty' && method === 'get') {
    return json({ points: 240, tier: 'Srebrny', visits_count: 8, next_tier_points: 400, history: [{ points: 40, reason: 'Wizyta – Strzyżenie męskie', created_at: new Date().toISOString() }] })
  }
  if (path === '/admin/stats' && method === 'get') {
    return json({
      users: 1240,
      salons: 118,
      bookings: 8420,
      revenue: 486000,
      blocked_users: 3,
      pending_verification: 5,
      reported_reviews: 1,
      by_role: { client: 1120, barber: 118, admin: 2 },
      by_status: { confirmed: 620, completed: 7200, cancelled: 420 },
    })
  }
  if (path === '/admin/users' && method === 'get') {
    return json({
      items: [
        { id: 'mock-user-1', email: 'demo@zarezerwuj.to', full_name: 'Jan Kowalski', role: 'client', is_blocked: false, is_active: true, created_at: new Date().toISOString() },
        { id: 'mock-user-2', email: 'salon@zarezerwuj.to', full_name: 'Marek Nowak', role: 'barber', is_blocked: false, is_active: true, created_at: new Date().toISOString() },
      ],
      total: 2,
      page: 1,
      size: 100,
    })
  }
  if (path === '/admin/salons' && method === 'get') {
    return json({
      items: MOCK_SALONS.map((s) => ({
        id: s.id,
        name: s.name,
        slug: s.slug,
        city: s.city,
        type: s.type,
        plan: s.plan,
        is_verified: s.is_verified,
        is_promoted: s.is_promoted,
        verification_status: s.verification_status,
        rating_avg: s.rating_avg,
        bookings_count: s.bookings_count,
        created_at: s.created_at,
      })),
      total: MOCK_SALONS.length,
      page: 1,
      size: 100,
    })
  }
  if (path === '/admin/reviews' && method === 'get') return json(MOCK_REVIEWS)

  // Fallback: pusta, poprawna odpowiedź
  return json(method === 'post' ? { detail: 'OK (tryb demo)' } : [])
}

export const mockAdapter: AxiosAdapter = async (config) => {
  const method = (config.method || 'get').toLowerCase()
  const params = (config.params || {}) as Record<string, any>
  let body: any = null
  try {
    body = config.data ? JSON.parse(config.data) : null
  } catch {
    body = config.data
  }

  // Krótkie opóźnienie, aby widoki pokazały stan ładowania
  await new Promise((r) => setTimeout(r, 120))

  const response = handle({ method, url: config.url || '', params, body })
  response.config = config as InternalAxiosRequestConfig
  return response
}
