import { http } from './http'
import type {
  AdminStats,
  AdminUser,
  AdminSalon,
  AuthResponse,
  AvailabilityResponse,
  Booking,
  BookingStats,
  Employee,
  GalleryImage,
  Loyalty,
  NextAvailableResponse,
  NotificationList,
  Paginated,
  Payment,
  PromoCode,
  Review,
  SalonCard,
  SalonDetail,
  SearchResponse,
  Service,
  TimeBlock,
  TimeOff,
  TokenPair,
  User,
  WorkingHour,
} from '@/types'

// ------------------------------------------------------------------ AUTH
export const authApi = {
  register: (payload: Record<string, unknown>) => http.post<AuthResponse>('/auth/register', payload).then((r) => r.data),
  login: (email: string, password: string) => http.post<AuthResponse>('/auth/login', { email, password }).then((r) => r.data),
  google: (id_token: string) => http.post<AuthResponse>('/auth/google', { id_token }).then((r) => r.data),
  me: () => http.get<User>('/auth/me').then((r) => r.data),
  updateMe: (payload: Partial<User> & { marketing_consent?: boolean }) => http.patch<User>('/auth/me', payload).then((r) => r.data),
  changePassword: (current_password: string, new_password: string) =>
    http.post('/auth/change-password', { current_password, new_password }).then((r) => r.data),
  logout: (refresh_token: string) => http.post('/auth/logout', { refresh_token }).then((r) => r.data),
  deleteMe: () => http.delete('/auth/me').then((r) => r.data),
}

// ---------------------------------------------------------------- SALONS
export interface SalonSearchParams {
  query?: string
  city?: string
  service_category?: string
  salon_type?: string
  min_price?: number
  max_price?: number
  min_rating?: number
  available_on?: string
  available_from?: string
  available_to?: string
  lat?: number
  lng?: number
  max_distance_km?: number
  sort?: string
  page?: number
  size?: number
}

export const salonApi = {
  search: (params: SalonSearchParams) => http.get<SearchResponse>('/salons', { params }).then((r) => r.data),
  detail: (id: string) => http.get<SalonDetail>(`/salons/${id}`).then((r) => r.data),
  mine: () => http.get<SalonDetail[]>('/salons/mine').then((r) => r.data),
  create: (payload: Record<string, unknown>) => http.post('/salons', payload).then((r) => r.data),
  update: (id: string, payload: Record<string, unknown>) => http.patch(`/salons/${id}`, payload).then((r) => r.data),
  toggleFavorite: (id: string) => http.post<{ detail: string }>(`/salons/${id}/favorite`).then((r) => r.data),
  gallery: (id: string) => http.get<GalleryImage[]>(`/salons/${id}/gallery`).then((r) => r.data),
  addGallery: (id: string, payload: { url: string; caption?: string }) => http.post<GalleryImage>(`/salons/${id}/gallery`, payload).then((r) => r.data),
  deleteGallery: (id: string, imageId: string) => http.delete(`/salons/${id}/gallery/${imageId}`).then((r) => r.data),
}

// --------------------------------------------------------------- BARBERS
export const barberApi = {
  list: (salon_id?: string) => http.get<Employee[]>('/barbers', { params: { salon_id } }).then((r) => r.data),
  top: (limit = 6) => http.get<Employee[]>('/barbers/top', { params: { limit } }).then((r) => r.data),
  get: (id: string) => http.get<Employee>(`/barbers/${id}`).then((r) => r.data),
  create: (payload: Record<string, unknown>, salon_id?: string) =>
    http.post<Employee>('/barbers', payload, { params: { salon_id } }).then((r) => r.data),
  update: (id: string, payload: Record<string, unknown>) => http.patch<Employee>(`/barbers/${id}`, payload).then((r) => r.data),
  remove: (id: string) => http.delete(`/barbers/${id}`).then((r) => r.data),
  setHours: (id: string, hours: WorkingHour[]) => http.put<WorkingHour[]>(`/barbers/${id}/working-hours`, hours).then((r) => r.data),
  timeOff: (id: string) => http.get<TimeOff[]>(`/barbers/${id}/time-off`).then((r) => r.data),
  addTimeOff: (id: string, payload: { start_date: string; end_date: string; reason?: string; is_recurring?: boolean }) =>
    http.post<TimeOff>(`/barbers/${id}/time-off`, payload).then((r) => r.data),
  deleteTimeOff: (id: string, timeOffId: string) => http.delete(`/barbers/${id}/time-off/${timeOffId}`).then((r) => r.data),
  blocks: (id: string) => http.get<TimeBlock[]>(`/barbers/${id}/blocks`).then((r) => r.data),
  addBlock: (id: string, payload: { start_at: string; end_at: string; reason?: string }) =>
    http.post<TimeBlock>(`/barbers/${id}/blocks`, payload).then((r) => r.data),
  deleteBlock: (id: string, blockId: string) => http.delete(`/barbers/${id}/blocks/${blockId}`).then((r) => r.data),
}

// -------------------------------------------------------------- SERVICES
export const serviceApi = {
  list: (salon_id?: string, include_inactive = false) =>
    http.get<Service[]>('/services', { params: { salon_id, include_inactive } }).then((r) => r.data),
  popular: (limit = 8) => http.get<Service[]>('/services/popular', { params: { limit } }).then((r) => r.data),
  create: (payload: Record<string, unknown>, salon_id?: string) =>
    http.post<Service>('/services', payload, { params: { salon_id } }).then((r) => r.data),
  update: (id: string, payload: Record<string, unknown>) => http.patch<Service>(`/services/${id}`, payload).then((r) => r.data),
  remove: (id: string) => http.delete(`/services/${id}`).then((r) => r.data),
}

// ---------------------------------------------------------- AVAILABILITY
export const availabilityApi = {
  slots: (salonId: string, serviceId: string, date: string, employeeId?: string) =>
    http
      .get<AvailabilityResponse>(`/availability/${salonId}`, { params: { service_id: serviceId, date, employee_id: employeeId } })
      .then((r) => r.data),
  next: (salonId: string, serviceId: string, employeeId?: string, days = 14, limit = 5) =>
    http
      .get<NextAvailableResponse>(`/availability/${salonId}/next`, { params: { service_id: serviceId, employee_id: employeeId, days, limit } })
      .then((r) => r.data),
}

// -------------------------------------------------------------- BOOKINGS
export const bookingApi = {
  create: (payload: Record<string, unknown>) => http.post<Booking>('/bookings', payload).then((r) => r.data),
  manual: (payload: Record<string, unknown>) => http.post<Booking>('/bookings/manual', payload).then((r) => r.data),
  my: (upcoming?: boolean) => http.get<Booking[]>('/bookings/my', { params: { upcoming } }).then((r) => r.data),
  detail: (id: string) => http.get<Booking>(`/bookings/${id}`).then((r) => r.data),
  salon: (salonId: string, params: Record<string, unknown> = {}) =>
    http.get<Booking[]>(`/bookings/salon/${salonId}`, { params }).then((r) => r.data),
  cancel: (id: string, reason?: string) => http.post<Booking>(`/bookings/${id}/cancel`, null, { params: { reason } }).then((r) => r.data),
  reschedule: (id: string, start_at: string, employee_id?: string) =>
    http.post<Booking>(`/bookings/${id}/reschedule`, { start_at, employee_id }).then((r) => r.data),
  confirm: (id: string) => http.post<Booking>(`/bookings/${id}/confirm`).then((r) => r.data),
  reject: (id: string, reason?: string) => http.post<Booking>(`/bookings/${id}/reject`, null, { params: { reason } }).then((r) => r.data),
  setStatus: (id: string, status: string) => http.patch<Booking>(`/bookings/${id}/status`, { status }).then((r) => r.data),
  stats: (salonId: string) => http.get<BookingStats>(`/bookings/salon/${salonId}/stats`).then((r) => r.data),
  runReminders: () => http.post('/bookings/reminders/run').then((r) => r.data),
}

// --------------------------------------------------------------- REVIEWS
export const reviewApi = {
  list: (params: { salon_id?: string; employee_id?: string; limit?: number; offset?: number }) =>
    http.get<Review[]>('/reviews', { params }).then((r) => r.data),
  create: (payload: { booking_id: string; rating: number; comment?: string }) => http.post<Review>('/reviews', payload).then((r) => r.data),
  report: (id: string, reason: string) => http.post(`/reviews/${id}/report`, { reason }).then((r) => r.data),
  remove: (id: string) => http.delete(`/reviews/${id}`).then((r) => r.data),
}

// --------------------------------------------------------- NOTIFICATIONS
export const notificationApi = {
  list: (unread_only = false, limit = 30) => http.get<NotificationList>('/notifications', { params: { unread_only, limit } }).then((r) => r.data),
  read: (id: string) => http.post(`/notifications/${id}/read`).then((r) => r.data),
  readAll: () => http.post('/notifications/read-all').then((r) => r.data),
}

// ------------------------------------------------------------- PAYMENTS
export const paymentApi = {
  init: (booking_id: string, provider: string) => http.post<Payment>('/payments/init', { booking_id, provider }).then((r) => r.data),
  simulateSuccess: (paymentId: string) => http.post<Payment>(`/payments/${paymentId}/simulate-success`).then((r) => r.data),
  byBooking: (bookingId: string) => http.get<Payment[]>(`/payments/booking/${bookingId}`).then((r) => r.data),
}

// --------------------------------------------------------------- CLIENT
export const clientApi = {
  favorites: () => http.get('/client/favorites').then((r) => r.data),
  joinWaitlist: (payload: Record<string, unknown>) => http.post('/client/waitlist', payload).then((r) => r.data),
  waitlist: () => http.get('/client/waitlist').then((r) => r.data),
  loyalty: () => http.get<Loyalty>('/client/loyalty').then((r) => r.data),
  validatePromo: (code: string) => http.post('/client/promo/validate', { code }).then((r) => r.data),
}

// ----------------------------------------------------------------- PROMO
export const promoApi = {
  list: () => http.get<PromoCode[]>('/promo-codes').then((r) => r.data),
  create: (payload: Record<string, unknown>) => http.post<PromoCode>('/promo-codes', payload).then((r) => r.data),
  remove: (id: string) => http.delete(`/promo-codes/${id}`).then((r) => r.data),
}

// ----------------------------------------------------------------- ADMIN
export const adminApi = {
  stats: () => http.get<AdminStats>('/admin/stats').then((r) => r.data),
  users: (params: Record<string, unknown> = {}) => http.get<Paginated<AdminUser>>('/admin/users', { params }).then((r) => r.data),
  blockUser: (id: string, reason?: string) => http.post(`/admin/users/${id}/block`, null, { params: { reason } }).then((r) => r.data),
  unblockUser: (id: string) => http.post(`/admin/users/${id}/unblock`).then((r) => r.data),
  salons: (params: Record<string, unknown> = {}) => http.get<Paginated<AdminSalon>>('/admin/salons', { params }).then((r) => r.data),
  verifySalon: (id: string, verified = true) => http.post<AdminSalon>(`/admin/salons/${id}/verify`, null, { params: { verified } }).then((r) => r.data),
  promoteSalon: (id: string, promoted = true) => http.post<AdminSalon>(`/admin/salons/${id}/promote`, null, { params: { promoted } }).then((r) => r.data),
  reviews: (status?: string) => http.get<Review[]>('/admin/reviews', { params: { status } }).then((r) => r.data),
  setReviewStatus: (id: string, status: string) => http.post(`/admin/reviews/${id}/status`, null, { params: { status } }).then((r) => r.data),
  emailLogs: () => http.get('/admin/email-logs').then((r) => r.data),
  bookings: () => http.get('/admin/bookings').then((r) => r.data),
}
