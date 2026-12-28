# Zarezerwuj.To

Kompletna aplikacja SaaS do rezerwacji wizyt u fryzjerów i barberów.
Trzy role: **klient**, **fryzjer/barber**, **administrator**.

- **Backend:** Python 3.12 · FastAPI · SQLAlchemy 2.0 (async) · Alembic · JWT + bcrypt · PostgreSQL
- **Frontend:** Vue 3 + TypeScript · Vite · Tailwind CSS · Pinia · Vue Router · Axios · Lucide · Day.js

---

## 1. Szybki start – wersja produkcyjna (Docker)

```bash
cd booking-platform
cp backend/.env.example backend/.env     # uzupełnij SECRET_KEY i dane poczty/płatności
docker compose up -d --build
```

- Aplikacja: <http://localhost:8080>
- API (OpenAPI): <http://localhost:8080/api/docs>
- PostgreSQL: wewnątrz sieci Dockera (port nie jest publikowany)

Migracje (`alembic upgrade head`) uruchamiają się automatycznie przy starcie kontenera `api`.
Dane demonstracyjne wgraj jednorazowo:

```bash
docker compose exec api python -m app.seed
```

## 2. Szybki start – wersja deweloperska

```bash
docker compose -f docker-compose.dev.yml up -d --build
# frontend: http://localhost:5173   backend: http://localhost:8000
```

Albo lokalnie bez Dockera (SQLite):

```bash
# backend
cd backend
python -m venv .venv && .venv/Scripts/activate      # Windows
pip install -r requirements.txt
$env:DATABASE_URL="sqlite+aiosqlite:///./dev.db"
.venv/Scripts/python.exe -m app.seed
.venv/Scripts/python.exe -m uvicorn app.main:app --reload --port 8000

# frontend (drugi terminal)
cd frontend
npm install
npm run dev
```

## 3. Konta demonstracyjne

| Rola | E-mail | Hasło |
| --- | --- | --- |
| Klient | `klient@zarezerwuj.to` | `Klient123!` |
| Fryzjer / barber | `salon@zarezerwuj.to` | `Salon123!` |
| Administrator | `admin@zarezerwuj.to` | `Admin123!` |

## 4. Tryb demonstracyjny frontendu (mocki)

Frontend potrafi działać bez backendu – z deterministycznych danych w `src/mocks/`:

```bash
cd frontend
VITE_USE_MOCKS=true npm run dev     # albo: echo "VITE_USE_MOCKS=true" > .env.local
```

Adapter (`src/services/mockAdapter.ts`) podmienia transport Axios **wyłącznie** przy
`VITE_USE_MOCKS=true`. W wersji produkcyjnej wszystkie widoki czytają z REST API.

## 5. Struktura

```
booking-platform/
├─ backend/
│  ├─ app/
│  │  ├─ api/v1/          routery REST (auth, salons, barbers, services, availability,
│  │  │                   bookings, reviews, notifications, admin, client, payments, promo)
│  │  ├─ core/            konfiguracja, bezpieczeństwo (JWT/bcrypt), wyjątki, zależności
│  │  ├─ db/              sesja, baza, init_db
│  │  ├─ models/          SQLAlchemy: user, salon, service, schedule, booking, review,
│  │  │                   notification, engagement (płatności, galeria, ulubione, lojalność)
│  │  ├─ schemas/         Pydantic (walidacja wejścia/wyjścia)
│  │  ├─ services/        logika domenowa: availability, booking, salon, notifications,
│  │  │                   loyalty, stats
│  │  ├─ seed.py          dane demonstracyjne
│  │  └─ main.py          aplikacja FastAPI, CORS, handlery błędów
│  ├─ alembic/            migracje (m.in. EXCLUDE anty-kolizyjny na PostgreSQL)
│  └─ tests/              pytest (przepływ rezerwacji)
├─ frontend/
│  ├─ public/             logo, favicon, robots.txt, sitemap.xml, manifest, social/*
│  ├─ scripts/            generate-social.mjs (banery OG/FB/X/Discord + ikony PWA)
│  └─ src/
│     ├─ components/      ui/, layout/, booking/
│     ├─ composables/     useFormat, useToast, useSeo
│     ├─ layouts/         PublicLayout, DashboardLayout
│     ├─ mocks/           dane demonstracyjne
│     ├─ router/          trasy + guardy ról
│     ├─ services/        http.ts, api.ts, mockAdapter.ts
│     ├─ stores/          auth, booking, notifications (Pinia)
│     └─ views/           publiczne, auth, client, barber, admin
├─ docker-compose.yml         produkcja
└─ docker-compose.dev.yml     deweloperski (hot reload)
```

## 6. System rezerwacji – zasady

- **Backend jest jedynym źródłem prawdy** o dostępności terminów (`GET /api/v1/availability/{salon_id}`).
- Kolizja terminu zwraca **HTTP 409** z kodem `slot_unavailable`.
- Ochrona przed podwójną rezerwacją:
  1. walidacja serwisowa (`booking_service`),
  2. `SELECT … FOR UPDATE` na pracowniku (PostgreSQL),
  3. ograniczenie `EXCLUDE USING gist` na `tstzrange(start_at, end_at)` w migracji Alembic.
- Slot uwzględnia: godziny pracy, przerwy, dni wolne, blokady ręczne i istniejące rezerwacje.

## 7. SEO, geo i social

- `index.html`: Open Graph, Twitter Cards, dane geo (`geo.region`, `geo.position`, `ICBM`), canonical, JSON-LD `WebSite` + `Organization` + `Service`.
- `src/composables/useSeo.ts`: per-widokowy tytuł, opis, OG, canonical, JSON-LD (`HairSalon`, `BreadcrumbList`, `FAQPage`) i `noindex` dla paneli.
- `public/robots.txt`, `public/sitemap.xml`, `public/site.webmanifest` (PWA).
- **Oryginalne logo** w `public/brand/`:
  `mark.svg` (znak nożyczek), `logo-full-light.svg`, `logo-full-dark.svg`, `logo-stacked.svg`.
- **Banery social** (regeneracja: `node scripts/generate-social.mjs`):
  - `social/og-image.png` — 1200×630 (Facebook, LinkedIn, Messenger, Discord embed)
  - `social/facebook-cover.png` — 820×312
  - `social/x-banner.png` — 1200×675
  - `social/discord-banner.png` — 960×540
  - `social/avatar-1024.png` — avatar 1024×1024
- Ikony PWA: `public/icons/icon-32/180/192/512.png`.

## 8. Optymalizacje

- Kompresja gzip + cache `immutable` dla `/assets/` w `frontend/nginx.conf`.
- Nagłówki bezpieczeństwa (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).
- Lazy-loading tras (dynamiczne `import()`), `loading="lazy"` dla zdjęć, `dns-prefetch` dla CDN obrazów.
- Trasowanie SPA z fallbackiem `try_files … /index.html`.
- Healthchecki kontenerów (`/health` dla API, `wget` dla Nginx).

## 9. Testy

```bash
cd backend
DATABASE_URL="sqlite+aiosqlite:///./test.db" .venv/Scripts/python.exe -m pytest tests -q
```

## 10. Zmienne środowiskowe

Zobacz `backend/.env.example` oraz `frontend/.env.example`.
Kluczowe: `DATABASE_URL`, `SECRET_KEY`, `FRONTEND_URL`, `CORS_ORIGINS`,
`VITE_API_BASE`, `VITE_USE_MOCKS`, opcjonalnie SMTP / Twilio / Stripe / P24 / Google OAuth.
