interface DemoUser {
  id: number;
  name: string;
  email: string;
  identity: {
    mode: 'services' | 'properties';
    brand_name: string;
    slug: string;
    default_language_code: string | null;
    default_currency_code: string | null;
    default_country_code: string | null;
    is_public: boolean;
  };
}

interface DemoState {
  user: DemoUser;
  branches: Record<string, unknown>[];
  units: Record<string, unknown>[];
  activities: Record<string, unknown>[];
  prices: Record<string, unknown>[];
  properties: Record<string, unknown>[];
  bookings: Record<string, unknown>[];
  workingHours: Record<string, Record<string, unknown>[]>;
  recurringTimeOffs: Record<string, Record<string, unknown>[]>;
  timeOffs: Record<string, Record<string, unknown>[]>;
  calendars: { id: string; summary: string; primary: boolean }[];
  selectedCalendarId: string | null;
}

const STORAGE_KEY = 'zarezerwujto.demo.state';

const COUNTRIES = [
  { id: 1, iso_alpha2: 'PL', official_name: 'Rzeczpospolita Polska', flag_emoji: '🇵🇱' },
  { id: 2, iso_alpha2: 'DE', official_name: 'Republika Federalna Niemiec', flag_emoji: '🇩🇪' },
  { id: 3, iso_alpha2: 'CZ', official_name: 'Republika Czeska', flag_emoji: '🇨🇿' },
  { id: 4, iso_alpha2: 'SK', official_name: 'Republika Słowacka', flag_emoji: '🇸🇰' },
  { id: 5, iso_alpha2: 'UA', official_name: 'Ukraina', flag_emoji: '🇺🇦' },
  { id: 6, iso_alpha2: 'FR', official_name: 'Republika Francuska', flag_emoji: '🇫🇷' },
  { id: 7, iso_alpha2: 'ES', official_name: 'Królestwo Hiszpanii', flag_emoji: '🇪🇸' },
  { id: 8, iso_alpha2: 'IT', official_name: 'Republika Włoska', flag_emoji: '🇮🇹' },
];

const LANGUAGES = [
  { id: 1, language_tag: 'pl-PL', local_name: 'Polski', flag_emoji: '🇵🇱' },
  { id: 2, language_tag: 'en-US', local_name: 'English', flag_emoji: '🇺🇸' },
  { id: 3, language_tag: 'de-DE', local_name: 'Deutsch', flag_emoji: '🇩🇪' },
  { id: 4, language_tag: 'cs-CZ', local_name: 'Čeština', flag_emoji: '🇨🇿' },
  { id: 5, language_tag: 'sk-SK', local_name: 'Slovenčina', flag_emoji: '🇸🇰' },
  { id: 6, language_tag: 'uk-UA', local_name: 'Українська', flag_emoji: '🇺🇦' },
];

const CURRENCIES = [
  { id: 1, currency_code: 'PLN', name: 'Polski złoty', flag_emoji: '🇵🇱' },
  { id: 2, currency_code: 'EUR', name: 'Euro', flag_emoji: '🇪🇺' },
  { id: 3, currency_code: 'USD', name: 'Dolar amerykański', flag_emoji: '🇺🇸' },
  { id: 4, currency_code: 'CZK', name: 'Korona czeska', flag_emoji: '🇨🇿' },
];

function createSeed(): DemoState {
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

function readState(): DemoState {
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

function writeState(state: DemoState): void {
  if (import.meta.client) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
}

function paginate<T>(rows: T[], page: number, perPage = 10) {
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

function nextPublicId(prefix: string): string {
  return `${prefix}-${Math.random().toString(16).slice(2, 10)}`;
}

function notFound(): never {
  throw new Error('Nie znaleziono zasobu (demo).');
}

export function useDemoApi() {
  const state = (): DemoState => readState();

  const handlers: Record<string, (path: string, query: Record<string, unknown>, body: Record<string, unknown>) => unknown> = {
    'GET /api/auth/me': () => ({ data: state().user }),

    'GET /api/activities': (_path, query) => {
      const current = state();

      return paginate(current.activities, Number(query.page ?? 1));
    },
    'POST /api/activities': (_path, _query, body) => {
      const current = state();
      const created = {
        public_id: nextPublicId('demo-activity'),
        name: String(body.name ?? ''),
        duration_minutes: Number(body.duration_minutes ?? 60),
        is_active: Boolean(body.is_active ?? true),
      };

      current.activities = [...current.activities, created];
      writeState(current);

      return created;
    },
    'DELETE /api/activities': (path) => {
      const current = state();
      const publicId = path.split('/').pop() as string;

      current.activities = current.activities.filter((item) => item.public_id !== publicId);
      writeState(current);

      return { message: 'Activity deleted.' };
    },

    'GET /api/branches': (_path, query) => {
      const current = state();

      return paginate(current.branches, Number(query.page ?? 1));
    },
    'POST /api/branches': (_path, _query, body) => {
      const current = state();
      const created = {
        public_id: nextPublicId('demo-branch'),
        name: String(body.name ?? ''),
        city: body.city ? String(body.city) : null,
        is_active: true,
      };

      current.branches = [...current.branches, created];
      writeState(current);

      return created;
    },
    'DELETE /api/branches': (path) => {
      const current = state();
      const publicId = path.split('/').pop() as string;

      current.branches = current.branches.filter((item) => item.public_id !== publicId);
      writeState(current);

      return { message: 'Branch deleted.' };
    },

    'GET /api/units': (_path, query) => {
      const current = state();

      return paginate(current.units, Number(query.page ?? 1));
    },
    'POST /api/units': (_path, _query, body) => {
      const current = state();
      const created = {
        public_id: nextPublicId('demo-unit'),
        name: String(body.name ?? ''),
        branch_id: Number(body.branch_id ?? 0),
        branch: current.branches.find((item) => item.id === Number(body.branch_id))?.name ?? null,
        description: body.description ? String(body.description) : null,
        is_active: true,
      };

      current.units = [...current.units, created];
      current.workingHours[String(created.public_id)] = [];
      current.recurringTimeOffs[String(created.public_id)] = [];
      current.timeOffs[String(created.public_id)] = [];
      writeState(current);

      return created;
    },
    'DELETE /api/units': (path) => {
      const current = state();
      const publicId = path.split('/').pop() as string;

      current.units = current.units.filter((item) => item.public_id !== publicId);
      writeState(current);

      return { message: 'Unit deleted.' };
    },

    'GET /api/prices': () => {
      const current = state();

      return {
        default_currency_code: current.user.identity.default_currency_code,
        branches: current.branches,
        units: current.units,
        activities: current.activities,
        prices: current.prices,
      };
    },
    'POST /api/prices': (_path, _query, body) => {
      const current = state();
      const unit = current.units.find((item) => item.id === Number(body.unit_id));
      const activity = current.activities.find((item) => item.id === Number(body.activity_id));

      if (!unit || !activity) {
        notFound();
      }

      const created = {
        id: current.prices.length + 1,
        price: String(body.price ?? '0'),
        unit: { public_id: unit.public_id, name: unit.name },
        activity: { public_id: activity.public_id, name: activity.name },
      };

      current.prices = [...current.prices, created];
      writeState(current);

      return created;
    },

    'GET /api/properties': (_path, query) => {
      const current = state();

      return paginate(current.properties, Number(query.page ?? 1));
    },
    'POST /api/properties': (_path, _query, body) => {
      const current = state();
      const created = {
        public_id: nextPublicId('demo-property'),
        name: String(body.name ?? ''),
        rental_type: String(body.rental_type ?? 'short_term'),
        property_type: String(body.property_type ?? 'apartment'),
        city: body.city ? String(body.city) : null,
        price_per_night: body.price_per_night ? String(body.price_per_night) : null,
        price_per_month: body.price_per_month ? String(body.price_per_month) : null,
        is_active: true,
      };

      current.properties = [...current.properties, created];
      writeState(current);

      return created;
    },

    'GET /api/bookings': () => {
      const current = state();

      return { data: current.bookings };
    },
    'POST /api/bookings': (path) => {
      const current = state();
      const publicId = path.split('/')[3];
      const booking = current.bookings.find((item) => item.public_id === publicId);

      if (!booking) {
        notFound();
      }

      booking.status = 'cancelled';
      writeState(current);

      return { message: 'Booking cancelled.' };
    },
    'PATCH /api/bookings': (path, _query, body) => {
      const current = state();
      const publicId = path.split('/')[3];
      const booking = current.bookings.find((item) => item.public_id === publicId);

      if (!booking) {
        notFound();
      }

      booking.status = String(body.status ?? booking.status);
      writeState(current);

      return booking;
    },

    'GET /api/identity': () => {
      const current = state();

      return {
        identity: current.user.identity,
        account_deletion: { has_pending_deletion: false, delete_requested_at: null, deletion_scheduled_for: null },
        languages: LANGUAGES.map((item) => ({ ...item, name: item.local_name })),
        currencies: CURRENCIES,
        countries: COUNTRIES,
        booking_modes: [
          { value: 'services', label: 'Usługi' },
          { value: 'properties', label: 'Nieruchomości' },
        ],
      };
    },
    'PATCH /api/identity': (_path, _query, body) => {
      const current = state();

      current.user.identity = { ...current.user.identity, ...(body as DemoUser['identity']) };
      writeState(current);

      return { message: 'identity.messages.updated', identity: current.user.identity };
    },

    'GET /api/region/countries': (_path, query) => paginate(COUNTRIES.map((item) => ({ ...item, is_active_for_user: true })), Number(query.page ?? 1)),
    'GET /api/region/languages': (_path, query) => paginate(LANGUAGES.map((item) => ({ ...item, is_active_for_user: true })), Number(query.page ?? 1)),
    'GET /api/region/currencies': (_path, query) => paginate(CURRENCIES.map((item) => ({ ...item, is_active_for_user: true })), Number(query.page ?? 1)),
    'PATCH /api/region/countries/status': () => ({ affected: 1 }),
    'PATCH /api/region/languages/status': () => ({ affected: 1 }),
    'PATCH /api/region/currencies/status': () => ({ affected: 1 }),

    'GET /api/integrations/calendar': () => {
      const current = state();

      return {
        integration: { id: 1, email: current.user.email, is_active: true },
        account: {
          provider_account_id: 'demo-google-account',
          email: current.user.email,
          name: current.user.name,
          timezone: current.selectedCalendarId,
        },
        calendars: current.calendars,
        connection_error: null,
      };
    },
    'POST /api/integrations/calendar': (_path, _query, body) => {
      const current = state();

      current.selectedCalendarId = String(body.calendar_id ?? current.selectedCalendarId);
      writeState(current);

      return { message: 'Calendar selected.' };
    },

    'GET /api/booking-options/slots': (_path, query) => {
      const unitId = String(query.unit_id ?? '');
      const date = String(query.date ?? '');
      const current = state();
      const dayOfWeek = new Date(`${date}T00:00:00`).getDay() || 7;
      const windows = (current.workingHours[unitId] ?? []).filter((row) => row.day_of_week === dayOfWeek);

      const slots: { starts_at: string; ends_at: string }[] = [];

      for (const window of windows) {
        const [startHour = 0, startMinute = 0] = String(window.start_time).split(':').map(Number);
        const [endHour = 0, endMinute = 0] = String(window.end_time).split(':').map(Number);
        const start = startHour * 60 + startMinute;
        const end = endHour * 60 + endMinute;

        for (let cursor = start; cursor + 60 <= end; cursor += 60) {
          const pad = (value: number) => String(value).padStart(2, '0');

          slots.push({
            starts_at: `${date}T${pad(Math.floor(cursor / 60))}:${pad(cursor % 60)}`,
            ends_at: `${date}T${pad(Math.floor((cursor + 60) / 60))}:${pad((cursor + 60) % 60)}`,
          });
        }
      }

      return { data: slots };
    },

    'GET /api/public-booking': () => {
      const current = state();

      return {
        brand_name: current.user.identity.brand_name,
        branches: current.branches.map((item) => ({ public_id: item.public_id, name: item.name })),
        units: current.units.map((item) => ({ public_id: item.public_id, name: item.name, branch_public_id: item.branch_id })),
        activities: current.activities.map((item) => ({
          public_id: item.public_id,
          name: item.name,
          duration_minutes: item.duration_minutes,
        })),
      };
    },
    'POST /api/public-booking': (_path, _query, body) => {
      const current = state();
      const created = {
        public_token: nextPublicId('demo-token'),
        public_id: nextPublicId('demo-booking'),
        starts_at: String(body.starts_at ?? ''),
        ends_at: String(body.starts_at ?? ''),
        status: 'confirmed',
        branch: { name: 'Oddział Centrum' },
        activity: { name: 'Konsultacja' },
      };

      current.bookings = [...current.bookings, created];
      writeState(current);

      return { public_token: created.public_token };
    },
  };

  const resolve = (method: string, path: string) => {
    const direct = `${method} ${path}`;

    if (handlers[direct]) {
      return handlers[direct];
    }

    const prefix = Object.keys(handlers)
      .filter((key) => key.startsWith(`${method} `))
      .find((key) => path.startsWith(key.slice(method.length + 1)));

    return prefix ? handlers[prefix] : null;
  };

  const request = async <T>(path: string, method: string, query: Record<string, unknown> = {}, body: Record<string, unknown> = {}): Promise<T> => {
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 180));

    const handler = resolve(method, path);

    if (!handler) {
      throw new Error(`Brak mocka dla ${method} ${path}`);
    }

    return handler(path, query, body) as T;
  };

  const reset = () => {
    writeState(createSeed());
  };

  return {
    request,
    get: <T>(path: string, query?: Record<string, unknown>) => request<T>(path, 'GET', query ?? {}),
    post: <T>(path: string, body?: unknown) => request<T>(path, 'POST', {}, (body ?? {}) as Record<string, unknown>),
    patch: <T>(path: string, body?: unknown) => request<T>(path, 'PATCH', {}, (body ?? {}) as Record<string, unknown>),
    put: <T>(path: string, body?: unknown) => request<T>(path, 'PUT', {}, (body ?? {}) as Record<string, unknown>),
    remove: <T>(path: string) => request<T>(path, 'DELETE'),
    reset,
  };
}
