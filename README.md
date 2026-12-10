# TicketHub: Event Ticket Booking

A full-stack app for browsing upcoming events and booking tickets. Users register, search events and book or cancel seats. Admins create, edit and delete events and release more seats.

The app was built test first. The commit history shows each red → green → refactor step: a `test:` commit with failing tests, then a `feat:`/`fix:` commit that makes them pass, then `refactor:` commits where cleanup was needed.

![Dashboard](docs/screenshots/dashboard.jpg)

---

## Features

**Users**
- Register and log in (JWT bearer tokens). Passwords are hashed with salted PBKDF2-SHA256.
- A dashboard of upcoming events, sorted by date, with search by name, venue, category, date range and price range.
- Book a chosen number of tickets. The Book button is disabled, with the reason shown, when an event is sold out or has started.
- **My Bookings** lists your bookings newest first. Each booking has a Cancel button while cancelling is still allowed.

**Admins**
- Create, edit and delete events. Event codes must be unique on both create and update.
- Add seats to any event, which also reopens a sold-out event.

**Business rules enforced by the API**

| Rule | Behaviour |
| --- | --- |
| Unique event code | `409 Event code 'X' is already in use` on create **and** update |
| Ticket count | Must be a whole number ≥ 1. `0`, `-2`, `1.5`, `"two"` and `null` return `422 Tickets must be a whole number of at least 1`. Seats are not changed |
| Not enough seats | `400 Only N seats are available` / `400 This event is sold out`. Seats are not changed |
| Event started | `400 This event has already started` (booking) / `400 Bookings cannot be cancelled after the event has started` |
| Booking record | Stores user, event, tickets, **total price at booking time**, booked-at timestamp, and status `confirmed` / `cancelled` |
| Cancelling | Only the owner (`403`), only once (`400 This booking is already cancelled`). Tickets go back to the seats available |
| Concurrency | Seats are taken with a conditional `UPDATE … WHERE seats_available >= n`. If two requests race for the last seats, one gets `409` and no seats are oversold |

## Tech stack

| Layer | Tools |
| --- | --- |
| Backend | Python 3.11, FastAPI, SQLAlchemy 2, SQLite (file database), PyJWT, pytest, pytest-cov |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Vitest, React Testing Library |

## Project structure

```
backend/
  app/
    main.py            # create_app() factory: wires routers, CORS, error handlers
    config.py          # Settings (env vars: DATABASE_URL, JWT_SECRET)
    database.py        # engine + session factory
    models.py          # User, Event, Booking (+ Category, BookingStatus enums)
    schemas.py         # Pydantic request/response models and validation
    security.py        # password hashing, JWT encode/decode
    clock.py           # UTC helpers; the clock is injected so tests can move time
    errors.py          # domain errors -> HTTP status codes
    dependencies.py    # DI: db session, services, current user, admin guard, clock
    services/          # business logic: AuthService, EventService, BookingService
    routers/           # thin HTTP layer: auth, events, bookings
    cli.py             # create-admin and seed commands
  tests/               # API, unit and CLI tests
frontend/
  src/
    api/               # fetch client + typed endpoint wrappers
    auth/              # AuthContext, route guards
    components/        # EventCard, EventForm, filter bar, layout, UI primitives
    pages/             # Login, Register, Dashboard, My Bookings, Admin
    lib/               # booking rules, formatting, token storage
    test/              # render helpers, fetch mock, fixtures
docs/screenshots/
prompts/               # (empty, kept with .gitkeep)
```

### Design notes (SOLID)

- **Single responsibility:** routers only translate HTTP. Services hold the business rules. `EventService` owns seat inventory (`reserve_seats` / `release_seats`), and `BookingService` uses it instead of changing seats itself.
- **Dependency inversion:** services get their session, their collaborators and the current time from FastAPI dependencies (`get_db`, `get_event_service`, `get_clock`). Tests swap in a temporary SQLite file and a `FakeClock` instead of patching internals.
- **Open/closed:** business errors subclass `DomainError` and carry their own HTTP status. A single exception handler turns any of them into a JSON `{"detail": ...}` response, so a new rule needs no new handler code.
- On the frontend, the booking rules in `lib/eventRules.ts` are pure functions. The pages call the API through `api/endpoints.ts` and never call `fetch` directly.

---

## Getting started

### Prerequisites
- Python 3.11+
- Node.js 20+ and npm

### 1. Backend

```bash
cd backend
python3 -m venv .venv
```

```bash
source .venv/bin/activate
```

```bash
pip install -r requirements.txt
```

Create an admin account (there is deliberately no public way to become an admin). Running this on an existing email promotes that user:

```bash
python -m app.cli create-admin --email admin@example.com --password <choose-a-password> --name Admin
```

Optionally load seven demo events:

```bash
python -m app.cli seed
```

Run the API on http://127.0.0.1:8000 (interactive docs at `/docs`):

```bash
uvicorn app.main:create_app --factory --reload --port 8000
```

Configuration is read from environment variables:

| Variable | Default |
| --- | --- |
| `DATABASE_URL` | `sqlite:///./event_booking.db` (a file in `backend/`) |
| `JWT_SECRET` | a development-only placeholder; **set a long random value in production** |

### 2. Frontend

```bash
cd frontend
npm install
```

```bash
npm run dev
```

Open http://localhost:5173. The Vite dev server proxies `/api` to the backend on port 8000.

A production build is created with `npm run build`, which runs `tsc` and then `vite build`.

---

## API

All event and booking routes need `Authorization: Bearer <token>`. Admin routes return `403` for non-admins.

| Method | Path | Access | Body / query |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | public | `{name, email, password}` |
| POST | `/api/auth/login` | public | `{email, password}` → `{access_token, token_type, user}` |
| POST | `/api/events` | admin | `{code, name, venue, category, starts_at, price, seats_available}` |
| GET | `/api/events` | user | upcoming events, soonest first |
| GET | `/api/events/search` | user | `name, venue, category, date_from, date_to, min_price, max_price` |
| PUT | `/api/events/{id}` | admin | same body as create |
| DELETE | `/api/events/{id}` | admin | also removes the event's bookings |
| POST | `/api/events/{id}/book` | user | `{"tickets": n}` |
| POST | `/api/events/{id}/add-seats` | admin | `{"seats": n}` |
| GET | `/api/bookings/me` | user | your bookings, newest first |
| POST | `/api/bookings/{id}/cancel` | booking owner | none |

Categories: `concert`, `conference`, `sports`, `theatre`. Datetimes are ISO 8601 and stored as UTC.

---

## Tests and coverage

### Backend: 68 tests, 100% coverage

```bash
cd backend
.venv/bin/pytest --cov=app --cov-report=term-missing
```

```
Name                              Stmts   Miss  Cover
-----------------------------------------------------
app/cli.py                           50      0   100%
app/clock.py                          9      0   100%
app/config.py                         9      0   100%
app/database.py                       9      0   100%
app/dependencies.py                  41      0   100%
app/errors.py                        21      0   100%
app/main.py                          17      0   100%
app/models.py                        46      0   100%
app/routers/auth.py                  11      0   100%
app/routers/bookings.py              17      0   100%
app/routers/events.py                27      0   100%
app/schemas.py                       77      0   100%
app/security.py                      22      0   100%
app/services/auth_service.py         27      0   100%
app/services/booking_service.py      45      0   100%
app/services/event_service.py        82      0   100%
-----------------------------------------------------
TOTAL                               510      0   100%
68 passed
```

Each test gets a fresh SQLite **file** database in a temporary folder and a controllable clock. That is how the "event has started" rules are tested: book, then `clock.advance(days=60)`.

### Frontend: 52 tests, ~95% line coverage

```bash
cd frontend
npm test
```

```bash
npm run coverage
```

```
 Test Files  12 passed (12)
      Tests  52 passed (52)
Statements   : 94.82% ( 330/348 )
Branches     : 91.4%  ( 202/221 )
Functions    : 92.53% ( 124/134 )
Lines        : 95.48% ( 296/310 )
```

The page tests render the real components inside the router and auth provider and mock only `fetch`, so the API client and endpoint wrappers are exercised too.

---

## Screenshots

| | |
| --- | --- |
| **Login** ![Login](docs/screenshots/login.jpg) | **Dashboard after booking** ![Dashboard](docs/screenshots/dashboard.jpg) |
| **Search: concerts up to ₹1,300** ![Search](docs/screenshots/search.jpg) | **My Bookings: cancel where allowed** ![My bookings](docs/screenshots/my-bookings.jpg) |
| **Admin: manage events and add seats** ![Admin](docs/screenshots/admin.jpg) | **Admin: duplicate event code rejected** ![Duplicate code](docs/screenshots/admin-duplicate-code.jpg) |

<p align="center"><b>Mobile layout</b><br><img src="docs/screenshots/mobile.jpg" width="320" alt="Mobile dashboard"></p>

---

## My AI Usage

### Tools used
- **Claude (Anthropic), through Claude Code**, an AI coding agent working in my local repository.

### How I used it
- **Scaffolding and boilerplate:** I asked Claude to set up the FastAPI app factory, the SQLAlchemy models, the Vite + Tailwind + Vitest configuration and the test helpers (the temporary database fixture, `FakeClock`, the `mockApi` fetch router).
- **TDD pairing:** for each feature, Claude first wrote the failing tests from the requirements (unique codes, ticket validation, start-time rules, cancellation rules) and committed them on their own. Then it wrote the code to make them pass and committed that separately, followed by refactor commits. I reviewed the tests against the specification before accepting the implementations.
- **Edge cases:** Claude suggested a few behaviours the brief didn't spell out, which I kept:
  - rejecting `1.5`, `"two"`, `true` and `null` as ticket counts instead of letting Pydantic silently coerce them;
  - an atomic seat update so two concurrent bookings cannot oversell;
  - a `409` when that race is lost;
  - keeping the price paid on the booking even if the event's price changes later.
- **Frontend UI:** Claude generated the React components and Tailwind styling, including the responsive layout and the mobile menu.
- **Verification and docs:** Claude ran the app in a browser to check the real flows (booking, cancelling, the duplicate-code error) and took the screenshots. It also drafted this README.
- Every commit Claude helped write carries a `Co-authored-by: Claude <noreply@anthropic.com>` trailer.

### Reflection
AI made the test-first workflow much faster. Writing the failing tests first gave the AI a precise target, and gave me an easy way to check its output: if the tests match the specification and pass, the behaviour is right. The most useful contributions were the edge cases it raised, such as type coercion of ticket counts and race conditions. The main risk was trusting generated code without reading it. Running the app for real caught a problem the unit tests had missed: the admin CLI accepted an `.local` email address that the login endpoint later rejected. That bug got its own red/green fix. My takeaway is that AI is a strong pair programmer when the human owns the specification and the review.
