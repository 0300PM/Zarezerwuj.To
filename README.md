# Zarezerwuj.To

![Nuxt](https://img.shields.io/badge/Nuxt-4-00DC82)
![NestJS](https://img.shields.io/badge/NestJS-11-E0234E)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6)
![Tailwind](https://img.shields.io/badge/Tailwind%20CSS-4-38BDF8)
![Docker](https://img.shields.io/badge/Docker-compose-2496ED)
![Open Source](https://img.shields.io/badge/open--source-yes-brightgreen)

**Zarezerwuj.To** to darmowy, otwarty system rezerwacji dla małych firm usługowych.

Aplikacja powstała z myślą o salonach, spa, masażystach, konsultantach, coachach, freelancerach i innych firmach
pracujących na terminach — takich, które potrzebują prostego sposobu przyjmowania rezerwacji online i synchronizacji
wizyt z kalendarzem właściciela.

Strona: **https://zarezerwuj.to**

---

## Dlaczego Zarezerwuj.To?

Wiele małych firm usługowych nie potrzebuje rozbudowanej platformy do planowania.

Potrzebuje czegoś znacznie prostszego:

- publicznej strony rezerwacji,
- konfiguracji usług i dostępności,
- zarządzania rezerwacjami opartego o kalendarz,
- mniej pracy administracyjnej,
- systemu, który rozumie, może hostować u siebie i rozwijać.

Zarezerwuj.To stawia na lekki proces rezerwacji: klient rezerwuje online, a wizyta trafia bezpośrednio do kalendarza
właściciela. Celem nie jest zastąpienie istniejących kalendarzy, ale dodanie nad nimi prostej warstwy rezerwacyjnej.

---

## Aktualny stan

Zarezerwuj.To obsługuje integrację z Google Calendar jako pierwszym dostawcą kalendarza.

W planach są kolejni dostawcy:

- Apple Calendar
- Microsoft Outlook Calendar
- dalsze integracje kalendarzowe i planistyczne

---

## Funkcje

### System rezerwacji

- Publiczne strony rezerwacji
- Struktura oddział / jednostka
- Aktywności przypisane do jednostek
- Godziny pracy
- Okresy nieobecności (jednorazowe i cykliczne)
- Czas trwania aktywności i bufory
- Automatyczne generowanie wolnych terminów
- Wykrywanie konfliktów terminów
- Anulowanie rezerwacji
- Zmiana statusu rezerwacji
- Praca w trybie „kalendarz przede wszystkim”

### Tryb nieruchomości

- Najem krótko- i długoterminowy
- Cena za noc lub za miesiąc
- Minimalny czas najmu, kaucja, opłata za sprzątanie
- Wspólna warstwa dostępności z trybem usług

### Przepływ kalendarza

- Połączenie dostawcy kalendarza (OAuth Google)
- Synchronizacja rezerwacji z kalendarzem właściciela
- Mniej pracy w osobnym panelu administracyjnym
- Rezerwacje blisko narzędzi, których właściciel już używa

### Zastosowania

Zarezerwuj.To sprawdzi się w:

- salonach urody
- fryzjerstwie
- masażu
- wellness i spa
- konsultingu
- coachingu
- freelance
- lokalnych firmach pracujących na terminy

---

## Stack technologiczny

### Backend (`server/`)

- NestJS 11
- TypeScript 5
- TypeORM
- MySQL 8 / MariaDB
- googleapis (Google Calendar)
- JSON Web Token w ciasteczku httpOnly

### Frontend (`web/`)

- Nuxt 4
- Vue 3
- TypeScript
- Tailwind CSS 4

### Infrastruktura

- Docker + docker-compose
- Trzy kontenery: `db`, `api`, `web`
- Integracja z dostawcą kalendarza

---

## Architektura

Backend jest podzielony na moduły domenowe, a frontend na strony i komponenty Nuxt.

```text
HTTP (kontroler Nest)
↓
DTO / walidacja
↓
Serwisy domenowe (availability, booking, public booking)
↓
Repozytoria / TypeORM
↓
Baza danych
```

### Zasady

- cienkie kontrolery,
- logika domenowa w serwisach,
- DTO między warstwami,
- obiekty zapytań dla odczytów,
- repozytoria jako abstrakcja nad TypeORM,
- centralna obsługa wyjątków domenowych,
- infrastruktura oddzielona od logiki domenowej.

---

## Diagram architektury

```mermaid
flowchart TD
    UI[Strony Nuxt 4 + Vue 3] --> API[API NestJS]

    API --> DTO[DTO / walidacja]
    DTO --> CTRL[Kontrolery]

    CTRL --> SRV[Serwisy domenowe]
    SRV --> REPO[Repozytoria TypeORM]
    REPO --> DB[(MySQL)]

    SRV --> GCAL[Google Calendar API]
    QUERY[Zapytania odczytu] --> REPO
    UI --> QUERY
```

---

## Struktura projektu

```text
.
├── docker-compose.yml
├── .env.docker.example
├── server
│   ├── Dockerfile
│   ├── .env.example
│   └── src
│       ├── main.ts
│       ├── app.module.ts
│       ├── config
│       ├── common
│       │   ├── decorators
│       │   ├── errors
│       │   ├── filters
│       │   ├── guards
│       │   └── domain
│       ├── database
│       │   ├── migrate.ts
│       │   └── seed.ts
│       ├── entities
│       ├── i18n
│       └── modules
│           ├── auth
│           ├── booking
│           ├── catalog
│           ├── identity
│           ├── integration
│           ├── locale
│           ├── public-booking
│           ├── region
│           └── webhook
└── web
    ├── Dockerfile
    ├── nuxt.config.ts
    ├── assets/css
    ├── components
    ├── composables
    ├── layouts
    └── pages
```

---

## Cykl życia rezerwacji

```text
pending → confirmed → completed
       ↘
        cancelled
```

### Zasady

- anulowanej rezerwacji nie można zmieniać,
- statusu nie można ustawić na tę samą wartość,
- anulowanie odbywa się wyłącznie przez dedykowaną akcję,
- konflikty terminów blokuje logika domenowa.

---

## Endpointy API

### Rezerwacje

```http
GET    /api/bookings
POST   /api/bookings/{id}/cancel
PATCH  /api/bookings/{id}/status
DELETE /api/bookings/{id}
```

### Publiczne rezerwacje

```http
GET  /api/public-booking/{slug}
POST /api/public-booking/{slug}/bookings
GET  /api/public-booking/{slug}/booking/{token}
GET  /api/public-booking/{slug}/booking/{token}/calendar.ics
```

### Katalog

```http
GET    /api/activities
POST   /api/activities
PATCH  /api/activities/{publicId}
DELETE /api/activities/{publicId}

GET    /api/branches
POST   /api/branches
PATCH  /api/branches/{publicId}
DELETE /api/branches/{publicId}

GET    /api/units
POST   /api/units
PUT    /api/units/{publicId}/working-hours
PUT    /api/units/{publicId}/recurring-time-offs
PUT    /api/units/{publicId}/time-offs

GET    /api/prices
POST   /api/prices

GET    /api/properties
POST   /api/properties
```

### Tożsamość, region, kalendarz

```http
GET   /api/identity
PATCH /api/identity

GET   /api/region/countries
PATCH /api/region/countries/status
GET   /api/region/languages
PATCH /api/region/languages/status
GET   /api/region/currencies
PATCH /api/region/currencies/status

GET  /api/integrations/calendar
GET  /api/integrations/calendar/google
POST /api/integrations/calendar/{integrationId}/select
```

---

## Uruchomienie w Dockerze

Skopiuj przykładową konfigurację:

```bash
cp .env.docker.example .env
```

Uruchom kontenery:

```bash
docker compose up --build
```

Aplikacja będzie dostępna pod adresem:

- frontend: http://localhost:3000
- API: http://localhost:3001
- MySQL: localhost:3306

Po pierwszym uruchomieniu wypełnij bazę danymi słownikowymi:

```bash
docker compose exec api node dist/database/seed.js
```

---

## Praca lokalna bez Dockera

Backend:

```bash
cd server
npm install
cp .env.example .env
npm run migrate
npm run seed
npm run dev
```

Frontend:

```bash
cd web
npm install
npm run dev
```

Domyślnie frontend łączy się z API pod `http://localhost:3001`. Adres można zmienić zmienną
`NUXT_PUBLIC_API_BASE`.

---

## Zmienne środowiskowe

| Zmienna | Opis |
| --- | --- |
| `DB_NAME` / `DB_DATABASE` | nazwa bazy danych |
| `DB_USERNAME` | użytkownik bazy |
| `DB_PASSWORD` | hasło bazy |
| `SESSION_SECRET` | sekret podpisu sesji |
| `FRONTEND_URL` | adres frontendu (redirecty po logowaniu) |
| `GOOGLE_CLIENT_ID` | identyfikator klienta Google OAuth |
| `GOOGLE_CLIENT_SECRET` | sekret klienta Google OAuth |
| `GOOGLE_REDIRECT_URI` | adres powrotu logowania |
| `GOOGLE_CALENDAR_REDIRECT_URI` | adres powrotu po połączeniu kalendarza |
| `NUXT_PUBLIC_API_BASE` | adres API dla frontendu |

---

## Tłumaczenia

Interfejs obsługuje 13 wersji językowych. Pliki tłumaczeń znajdują się w `server/src/i18n/*.json`,
a wybrany język zapisywany jest w ciasteczku `zarezerwujto_locale`.

---

## Plan rozwoju

- integracja z Apple Calendar,
- integracja z Microsoft Outlook Calendar,
- kolejni dostawcy kalendarza,
- ulepszone publiczne strony rezerwacji,
- elastyczniejsze reguły dostępności,
- lepsza dokumentacja self-hostingu,
- więcej przykładów wdrożeń,
- przewodnik produkcyjny Dockera,
- dodatkowe testy i dane przykładowe.

---

## Współpraca

Wkład jest mile widziany. Możesz pomóc przez:

- zgłaszanie błędów,
- ulepszanie dokumentacji,
- proponowanie funkcji,
- dodawanie testów,
- rozwijanie integracji kalendarzowych,
- wysyłanie pull requestów.

---

## Licencja

Zarezerwuj.To jest oprogramowaniem open source. Szczegóły w pliku licencji w repozytorium.

---

## Autor

**Roman Kocián**
Programista backendu PHP/Laravel
Założyciel Olaao.com i Zarezerwuj.To

- Olaao: https://olaao.com
- Zarezerwuj.To: https://zarezerwuj.to
