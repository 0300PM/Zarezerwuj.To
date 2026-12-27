import { COUNTRIES, CURRENCIES, LANGUAGES, nextPublicId, notFound, paginate, readState, writeState } from './store';
import type { DemoHandler, DemoUser } from './types';

export const accountHandlers: Record<string, DemoHandler> = {
  'GET /api/bookings': () => ({ data: readState().bookings }),
  'POST /api/bookings': (path) => {
    const current = readState();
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
    const current = readState();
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
    const current = readState();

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
    const current = readState();

    current.user.identity = { ...current.user.identity, ...(body as DemoUser['identity']) };
    writeState(current);

    return { message: 'identity.messages.updated', identity: current.user.identity };
  },

  'GET /api/region/countries': (_path, query) =>
    paginate(
      COUNTRIES.map((item) => ({ ...item, is_active_for_user: true })),
      Number(query.page ?? 1),
    ),
  'GET /api/region/languages': (_path, query) =>
    paginate(
      LANGUAGES.map((item) => ({ ...item, is_active_for_user: true })),
      Number(query.page ?? 1),
    ),
  'GET /api/region/currencies': (_path, query) =>
    paginate(
      CURRENCIES.map((item) => ({ ...item, is_active_for_user: true })),
      Number(query.page ?? 1),
    ),
  'PATCH /api/region/countries/status': () => ({ affected: 1 }),
  'PATCH /api/region/languages/status': () => ({ affected: 1 }),
  'PATCH /api/region/currencies/status': () => ({ affected: 1 }),

  'GET /api/integrations/calendar': () => {
    const current = readState();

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
    const current = readState();

    current.selectedCalendarId = String(body.calendar_id ?? current.selectedCalendarId);
    writeState(current);

    return { message: 'Calendar selected.' };
  },

  'GET /api/booking-options/slots': (_path, query) => {
    const unitId = String(query.unit_id ?? '');
    const date = String(query.date ?? '');
    const current = readState();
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
    const current = readState();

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
    const current = readState();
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
