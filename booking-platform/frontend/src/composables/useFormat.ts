import dayjs from 'dayjs'
import 'dayjs/locale/pl'
import relativeTime from 'dayjs/plugin/relativeTime'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore'

dayjs.extend(relativeTime)
dayjs.extend(utc)
dayjs.extend(timezone)
dayjs.extend(isSameOrBefore)
dayjs.locale('pl')

export const TZ = 'Europe/Warsaw'

export function useFormat() {
  const formatDate = (value?: string | Date | null, fmt = 'D MMMM YYYY') => (value ? dayjs(value).tz(TZ).format(fmt) : '—')
  const formatDateTime = (value?: string | Date | null) => (value ? dayjs(value).tz(TZ).format('D MMM YYYY, HH:mm') : '—')
  const formatTime = (value?: string | Date | null) => (value ? dayjs(value).tz(TZ).format('HH:mm') : '—')
  const formatDayShort = (value?: string | Date | null) => (value ? dayjs(value).tz(TZ).format('dd') : '')
  const formatDateNumeric = (value?: string | Date | null) => (value ? dayjs(value).tz(TZ).format('DD.MM.YYYY') : '—')
  const fromNow = (value?: string | Date | null) => (value ? dayjs(value).fromNow() : '')
  const price = (value?: number | null) =>
    value === null || value === undefined ? '—' : new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN', maximumFractionDigits: 0 }).format(value)
  const priceExact = (value?: number | null) =>
    value === null || value === undefined ? '—' : new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(value)

  return { formatDate, formatDateTime, formatTime, formatDayShort, formatDateNumeric, fromNow, price, priceExact, dayjs }
}

export const SERVICE_CATEGORIES: Record<string, string> = {
  strzyzenie: 'Strzyżenie',
  broda: 'Broda',
  golenie: 'Golenie',
  koloryzacja: 'Koloryzacja',
  stylizacja: 'Stylizacja',
  pielegnacja: 'Pielęgnacja',
  inne: 'Inne',
}

export const SALON_TYPES: Record<string, string> = {
  barber: 'Barber shop',
  hairdresser: 'Salon fryzjerski',
  beauty: 'Salon beauty',
}

export const BOOKING_STATUSES: Record<string, { label: string; cls: string }> = {
  pending: { label: 'Oczekuje', cls: 'bg-amber-100 text-amber-800' },
  confirmed: { label: 'Potwierdzona', cls: 'bg-emerald-100 text-emerald-800' },
  completed: { label: 'Zakończona', cls: 'bg-ink-100 text-ink-700' },
  cancelled: { label: 'Anulowana', cls: 'bg-rose-100 text-rose-700' },
  no_show: { label: 'Nieobecność', cls: 'bg-ink-200 text-ink-600' },
}

export const WEEKDAYS = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela']
export const WEEKDAYS_SHORT = ['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Nd']
