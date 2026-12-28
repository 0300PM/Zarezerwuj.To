export type Role = 'client' | 'barber' | 'admin'

export interface User {
  id: string
  email: string
  full_name: string
  phone?: string | null
  avatar_url?: string | null
  role: Role
  is_active: boolean
  is_blocked: boolean
  email_verified: boolean
  salon_id?: string | null
  created_at?: string
}

export interface TokenPair {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
}

export interface AuthResponse {
  user: User
  tokens: TokenPair
}

export type SalonType = 'barber' | 'hairdresser' | 'beauty'
export type SalonPlan = 'free' | 'premium'

export interface SalonCard {
  id: string
  slug: string
  name: string
  type: SalonType
  city: string
  street: string
  rating_avg: number
  rating_count: number
  price_min: number | null
  price_max: number | null
  cover_image_url: string | null
  is_verified: boolean
  is_promoted: boolean
  plan: SalonPlan
  barber_name: string | null
  next_available_at: string | null
  distance_km: number | null
  employees_count: number
  services_count: number
  bookings_count: number
  latitude: number | null
  longitude: number | null
}

export interface SearchResponse {
  items: SalonCard[]
  total: number
  page: number
  size: number
  pages: number
}

export interface EmployeeBrief {
  id: string
  full_name: string
  title?: string | null
  avatar_url?: string | null
  rating_avg: number
  rating_count: number
  is_active: boolean
}

export interface ServiceBrief {
  id: string
  name: string
  category: string
  price: number
  duration_minutes: number
}

export interface Service {
  id: string
  salon_id: string
  category: string
  name: string
  description?: string | null
  price: number
  duration_minutes: number
  buffer_minutes: number
  is_active: boolean
  is_popular: boolean
  sort_order: number
  employee_ids: string[]
}

export interface Employee extends EmployeeBrief {
  salon_id: string
  bio?: string | null
  phone?: string | null
  color: string
  is_owner: boolean
  sort_order: number
  working_hours: WorkingHour[]
}

export interface WorkingHour {
  id?: string
  weekday: number
  start_time: string
  end_time: string
  break_start?: string | null
  break_end?: string | null
  is_day_off: boolean
}

export interface TimeOff {
  id: string
  start_date: string
  end_date: string
  reason?: string | null
  is_recurring: boolean
}

export interface TimeBlock {
  id: string
  start_at: string
  end_at: string
  reason?: string | null
}

export interface GalleryImage {
  id: string
  url: string
  caption?: string | null
  sort_order: number
}

export interface SalonDetail {
  id: string
  owner_id: string
  name: string
  slug: string
  description?: string | null
  type: SalonType
  phone?: string | null
  email?: string | null
  website?: string | null
  street: string
  postal_code: string
  city: string
  voivodeship?: string | null
  latitude?: number | null
  longitude?: number | null
  cover_image_url?: string | null
  logo_url?: string | null
  plan: SalonPlan
  requires_approval: boolean
  online_payment_enabled: boolean
  deposit_required: boolean
  deposit_percent: number
  is_active: boolean
  is_verified: boolean
  verification_status: string
  is_promoted: boolean
  rating_avg: number
  rating_count: number
  bookings_count: number
  seat_count: number
  slot_step_minutes: number
  booking_horizon_days: number
  min_lead_minutes: number
  employees: EmployeeBrief[]
  services: ServiceBrief[]
  gallery: GalleryImage[]
  is_favorite: boolean
  created_at?: string
}

export interface Slot {
  start_at: string
  end_at: string
  employee_id: string
  employee_name: string
}

export interface AvailabilityResponse {
  date: string
  service_id: string
  employee_id?: string | null
  slots: Slot[]
  next_available?: Slot | null
}

export interface NextAvailableResponse {
  date?: string | null
  slots: Slot[]
}

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show'

export interface Booking {
  id: string
  salon_id: string
  employee_id: string
  service_id: string
  client_id?: string | null
  client_name: string
  client_email?: string | null
  client_phone?: string | null
  notes?: string | null
  start_at: string
  end_at: string
  duration_minutes: number
  price: number
  discount_amount: number
  promo_code?: string | null
  status: BookingStatus
  payment_status: string
  payment_method: string
  amount_paid: number
  source: string
  created_at: string
  salon_name?: string | null
  salon_address?: string | null
  salon_phone?: string | null
  service_name?: string | null
  employee_name?: string | null
  review_id?: string | null
}

export interface BookingStats {
  today_count: number
  upcoming_count: number
  week_count: number
  month_revenue: number
  expected_revenue: number
  new_clients: number
  total_clients: number
  top_services: { service_id: string; name: string; count: number }[]
  completion_rate: number
  by_day: { date: string; count: number }[]
  by_status: Record<string, number>
}

export interface Review {
  id: string
  booking_id: string
  salon_id: string
  employee_id?: string | null
  client_id: string
  rating: number
  comment?: string | null
  status: string
  created_at: string
  client_name?: string | null
  service_name?: string | null
}

export interface AppNotification {
  id: string
  type: string
  title: string
  body: string
  booking_id?: string | null
  is_read: boolean
  created_at: string
}

export interface NotificationList {
  items: AppNotification[]
  unread: number
}

export interface Payment {
  id: string
  booking_id: string
  provider: string
  amount: number
  currency: string
  status: string
  checkout_url?: string | null
  paid_at?: string | null
}

export interface PromoCode {
  id: string
  code: string
  salon_id?: string | null
  discount_type: string
  discount_value: number
  used_count: number
  max_uses?: number | null
  is_active: boolean
  valid_from?: string | null
  valid_until?: string | null
}

export interface Loyalty {
  points: number
  tier: string
  visits_count: number
  next_tier_points: number
  history: { points: number; reason: string; created_at: string }[]
}

export interface AdminStats {
  users: number
  salons: number
  bookings: number
  revenue: number
  blocked_users: number
  pending_verification: number
  reported_reviews: number
  by_role: Record<string, number>
  by_status: Record<string, number>
}

export interface AdminUser {
  id: string
  email: string
  full_name: string
  role: Role
  is_blocked: boolean
  is_active: boolean
  created_at: string
}

export interface AdminSalon {
  id: string
  name: string
  slug: string
  city: string
  type: SalonType
  plan: SalonPlan
  is_verified: boolean
  is_promoted: boolean
  verification_status: string
  rating_avg: number
  bookings_count: number
  created_at: string
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  size: number
}
