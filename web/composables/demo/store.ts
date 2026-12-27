import type { DemoState } from './types';

export const STORAGE_KEY = 'zarezerwujto.demo.state';

export const COUNTRIES = [
  { id: 1, iso_alpha2: 'PL', official_name: 'Rzeczpospolita Polska', flag_emoji: '🇵🇱' },
  { id: 2, iso_alpha2: 'DE', official_name: 'Republika Federalna Niemiec', flag_emoji: '🇩🇪' },
  { id: 3, iso_alpha2: 'CZ', official_name: 'Republika Czeska', flag_emoji: '🇨🇿' },
  { id: 4, iso_alpha2: 'SK', official_name: 'Republika Słowacka', flag_emoji: '🇸🇰' },
  { id: 5, iso_alpha2: 'UA', official_name: 'Ukraina', flag_emoji: '🇺🇦' },
  { id: 6, iso_alpha2: 'FR', official_name: 'Republika Francuska', flag_emoji: '🇫🇷' },
  { id: 7, iso_alpha2: 'ES', official_name: 'Królestwo Hiszpanii', flag_emoji: '🇪🇸' },
  { id: 8, iso_alpha2: 'IT', official_name: 'Republika Włoska', flag_emoji: '🇮🇹' },
];

export const LANGUAGES = [
  { id: 1, language_tag: 'pl-PL', local_name: 'Polski', flag_emoji: '🇵🇱' },
  { id: 2, language_tag: 'en-US', local_name: 'English', flag_emoji: '🇺🇸' },
  { id: 3, language_tag: 'de-DE', local_name: 'Deutsch', flag_emoji: '🇩🇪' },
  { id: 4, language_tag: 'cs-CZ', local_name: 'Čeština', flag_emoji: '🇨🇿' },
  { id: 5, language_tag: 'sk-SK', local_name: 'Slovenčina', flag_emoji: '🇸🇰' },
  { id: 6, language_tag: 'uk-UA', local_name: 'Українська', flag_emoji: '🇺🇦' },
];

export const CURRENCIES = [
  { id: 1, currency_code: 'PLN', name: 'Polski złoty', flag_emoji: '🇵🇱' },
  { id: 2, currency_code: 'EUR', name: 'Euro', flag_emoji: '🇪🇺' },
  { id: 3, currency_code: 'USD', name: 'Dolar amerykański', flag_emoji: '🇺🇸' },
  { id: 4, currency_code: 'CZK', name: 'Korona czeska', flag_emoji: '🇨🇿' },
];

export function createSeed(): DemoState {
  return {
    user: {
      id: 1,
      name: 'Demo Konto',
      email: 'demo@zarezerwuj.to',
      identity: {
        mode: 'services',
        brand_name: 'Studio Demo',
        slug: 'studio-demo',
        default_language_code: 'pl-PL',
        default_currency_code: 'PLN',
        default_country_code: 'PL',
        is_public: true,
      },
    },
    branches: [
      { public_id: 'demo-branch-1', name: 'Oddział Centrum', city: 'Warszawa', is_active: true },
      { public_id: 'demo-branch-2', name: 'Oddział Mokotów', city: 'Warszawa', is_active: true },
    ],
    units: [
      { public_id: 'demo-unit-1', name: 'Gabinet 1', branch_id: 1, branch: 'Oddział Centrum', description: 'Gabinet zabiegowy', is_active: true },
      { public_id: 'demo-unit-2', name: 'Gabinet 2', branch_id: 1, branch: 'Oddział Centrum', description: 'Gabinet konsultacyjny', is_active: true },
      { public_id: 'demo-unit-3', name: 'Sala A', branch_id: 2, branch: 'Oddział Mokotów', description: 'Sala ćwiczeń', is_active: true },
    ],
    activities: [
      { public_id: 'demo-activity-1', name: 'Konsultacja', duration_minutes: 60, is_active: true },
      { public_id: 'demo-activity-2', name: 'Masaż relaksacyjny', duration_minutes: 90, is_active: true },
      { public_id: 'demo-activity-3', name: 'Zabieg pielęgnacyjny', duration_minutes: 45, is_active: true },
    ],
    prices: [
      { id: 1, price: '180.00', unit: { public_id: 'demo-unit-1', name: 'Gabinet 1' }, activity: { public_id: 'demo-activity-1', name: 'Konsultacja' } },
      { id: 2, price: '240.00', unit: { public_id: 'demo-unit-1', name: 'Gabinet 1' }, activity: { public_id: 'demo-activity-2', name: 'Masaż relaksacyjny' } },
      { id: 3, price: '150.00', unit: { public_id: 'demo-unit-2', name: 'Gabinet 2' }, activity: { public_id: 'demo-activity-3', name: 'Zabieg pielęgnacyjny' } },
    ],
    properties: [
      {
        public_id: 'demo-property-1',
        name: 'Apartament Mokotów',
        rental_type: 'short_term',
        property_type: 'apartment',
        city: 'Warszawa',
        price_per_night: '420.00',
        price_per_month: null,
        is_active: true,
      },
      {
        public_id: 'demo-property-2',
        name: 'Kawalerka Śródmieście',
        rental_type: 'long_term',
        property_type: 'apartment',
        city: 'Warszawa',
        price_per_night: null,
        price_per_month: '3200.00',
        is_active: true,
      },
    ],
    bookings: [
      {
        public_id: 'demo-booking-1',
        starts_at: '2025-01-14 10:00',
        status: 'confirmed',
        activity: { name: 'Konsultacja' },
      },
      {
        public_id: 'demo-booking-2',
        starts_at: '2025-01-16 14:30',
        status: 'pending',
        activity: { name: 'Masaż relaksacyjny' },
      },
    ],
    workingHours: {
      'demo-unit-1': [
        { id: 1, day_of_week: 1, start_time: '09:00', end_time: '17:00', is_active: true },
        { id: 2, day_of_week: 2, start_time: '09:00', end_time: '17:00', is_active: true },
        { id: 3, day_of_week: 3, start_time: '09:00', end_time: '17:00', is_active: true },
        { id: 4, day_of_week: 4, start_time: '09:00', end_time: '17:00', is_active: true },
        { id: 5, day_of_week: 5, start_time: '09:00', end_time: '15:00', is_active: true },
      ],
      'demo-unit-2': [{ id: 4, day_of_week: 1, start_time: '10:00', end_time: '18:00', is_active: true }],
      'demo-unit-3': [{ id: 5, day_of_week: 3, start_time: '08:00', end_time: '16:00', is_active: true }],
    },
    recurringTimeOffs: {
      'demo-unit-1': [{ id: 1, day_of_week: 3, start_time: '12:00', end_time: '13:00', reason: 'Przerwa techniczna', is_active: true, valid_from: null, valid_until: null }],
      'demo-unit-2': [],
      'demo-unit-3': [],
    },
    timeOffs: {
      'demo-unit-1': [{ id: 1, starts_at: '2025-02-03T09:00', ends_at: '2025-02-05T17:00', reason: 'Urlop' }],
      'demo-unit-2': [],
      'demo-unit-3': [],
    },
    calendars: [
      { id: 'demo-calendar-1', summary: 'Kalendarz główny', primary: true },
      { id: 'demo-calendar-2', summary: 'Praca — rezerwacje', primary: false },
    ],
    selectedCalendarId: 'demo-calendar-1',
  };
}

export function readState(): DemoState {
  if (!import.meta.client) {
    return createSeed();
  }

  const raw = localStorage.getItem(STORAGE_KEY);

  if (!raw) {
    const seed = createSeed();

    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));

    return seed;
  }

  try {
    return JSON.parse(raw) as DemoState;
  } catch {
    const seed = createSeed();

    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));

    return seed;
  }
}

export function writeState(state: DemoState): void {
  if (import.meta.client) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
}

export function paginate<T>(rows: T[], page: number, perPage = 10) {
  const currentPage = Math.max(1, page);
  const start = (currentPage - 1) * perPage;

  return {
    data: rows.slice(start, start + perPage),
    meta: {
      current_page: currentPage,
      per_page: perPage,
      total: rows.length,
      last_page: Math.max(1, Math.ceil(rows.length / perPage)),
    },
  };
}

export function nextPublicId(prefix: string): string {
  return `${prefix}-${Math.random().toString(16).slice(2, 10)}`;
}

export function notFound(): never {
  throw new Error('Nie znaleziono zasobu (demo).');
}
