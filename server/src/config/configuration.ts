export interface AppConfig {
  port: number;
  nodeEnv: string;
  appName: string;
  appUrl: string;
  apiUrl: string;
  frontendUrl: string;
  timezone: string;
  fallbackLocale: string;
  sessionSecret: string;
  sessionLifetimeMinutes: number;
  database: {
    host: string;
    port: number;
    name: string;
    username: string;
    password: string;
  };
  google: {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
    calendarRedirectUri: string;
  };
}

export const configuration = (): AppConfig => ({
  port: Number(process.env.PORT ?? 3001),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  appName: process.env.APP_NAME ?? 'Zarezerwuj.To',
  appUrl: process.env.APP_URL ?? 'http://localhost:3000',
  apiUrl: process.env.API_URL ?? 'http://localhost:3001',
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:3000',
  timezone: process.env.APP_TIMEZONE ?? 'UTC',
  fallbackLocale: process.env.FALLBACK_LOCALE ?? 'en-US',
  sessionSecret: process.env.SESSION_SECRET ?? 'zarezerwujto-session-secret',
  sessionLifetimeMinutes: Number(process.env.SESSION_LIFETIME ?? 120),
  database: {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 3306),
    name: process.env.DB_DATABASE ?? 'zarezerwujto',
    username: process.env.DB_USERNAME ?? 'zarezerwujto',
    password: process.env.DB_PASSWORD ?? 'secret',
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID ?? '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
    redirectUri: process.env.GOOGLE_REDIRECT_URI ?? 'http://localhost:3001/api/auth/google/callback',
    calendarRedirectUri:
      process.env.GOOGLE_CALENDAR_REDIRECT_URI ??
      'http://localhost:3001/api/integrations/calendar/google/callback',
  },
});
