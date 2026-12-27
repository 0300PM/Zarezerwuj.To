import { nextPublicId, notFound, paginate, readState, writeState } from './store';
import type { DemoHandler } from './types';

export const catalogHandlers: Record<string, DemoHandler> = {
  'GET /api/auth/me': () => ({ data: readState().user }),

  'GET /api/activities': (_path, query) => paginate(readState().activities, Number(query.page ?? 1)),
  'POST /api/activities': (_path, _query, body) => {
    const current = readState();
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
    const current = readState();
    const publicId = path.split('/').pop() as string;

    current.activities = current.activities.filter((item) => item.public_id !== publicId);
    writeState(current);

    return { message: 'Activity deleted.' };
  },

  'GET /api/branches': (_path, query) => paginate(readState().branches, Number(query.page ?? 1)),
  'POST /api/branches': (_path, _query, body) => {
    const current = readState();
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
    const current = readState();
    const publicId = path.split('/').pop() as string;

    current.branches = current.branches.filter((item) => item.public_id !== publicId);
    writeState(current);

    return { message: 'Branch deleted.' };
  },

  'GET /api/units': (_path, query) => paginate(readState().units, Number(query.page ?? 1)),
  'POST /api/units': (_path, _query, body) => {
    const current = readState();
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
    const current = readState();
    const publicId = path.split('/').pop() as string;

    current.units = current.units.filter((item) => item.public_id !== publicId);
    writeState(current);

    return { message: 'Unit deleted.' };
  },

  'GET /api/prices': () => {
    const current = readState();

    return {
      default_currency_code: current.user.identity.default_currency_code,
      branches: current.branches,
      units: current.units,
      activities: current.activities,
      prices: current.prices,
    };
  },
  'POST /api/prices': (_path, _query, body) => {
    const current = readState();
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

  'GET /api/properties': (_path, query) => paginate(readState().properties, Number(query.page ?? 1)),
  'POST /api/properties': (_path, _query, body) => {
    const current = readState();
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
};
