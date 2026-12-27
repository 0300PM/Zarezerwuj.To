export interface DemoUser {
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

export interface DemoState {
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

export type DemoHandler = (
  path: string,
  query: Record<string, unknown>,
  body: Record<string, unknown>,
) => unknown;
