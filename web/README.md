# UTrello Web

A local-first, bilingual (English / Persian with RTL) planner for UTrello. It keeps the CLI's domain rules (overlap rules, per-user IDs and join-event invitations) while using a real Jalali calendar with official holidays sourced from [time.ir](https://www.time.ir/). Everything is stored in a local JSON file, so your data survives restarts. The original C++ CLI and its 360-day date rules are left untouched.

## Run locally

Requirements: Node.js 18 or newer.

```bash
cd web
npm install          # already done if node_modules exists
npm start            # serves the built app on http://localhost:8787
```

For development with hot reload:

```bash
cd web
npm run dev          # API on :8787 + Vite on http://localhost:5173
```

To rebuild the frontend after changes:

```bash
cd web
npm run build
npm start
```

The server port can be changed with the `PORT` environment variable, for example `PORT=9000 npm start`.

## Where data lives

- `web/data/db.json` — users, sessions, tasks, events, periodic events and join events. Created automatically on first write. Delete this file to reset the app.
- `web/data/timeir-cache.json` — cached holiday data fetched from time.ir. Created automatically; delete it to force a fresh download.
- `web/server/holidays.csv` — offline fallback holiday dates used only if time.ir cannot be reached and no cache exists.

Browser-side preferences (session token, language and light/dark theme) are stored in `localStorage`. Language and theme are remembered between visits.

## time.ir calendar integration

The web backend fetches the yearly Persian calendar from time.ir (the public `api.time.ir` calendar endpoint, with time.ir's own yearly calendar action as a fallback). The fetched data is normalized and cached locally in `web/data/timeir-cache.json`.

- Real Jalali month lengths are used (31 days for months 1–6, 30 for months 7–11, and 29/30 for Esfand).
- Only official holidays from time.ir are kept. Non-holiday events/occasions are filtered out by the backend before the data is cached or sent to the client.
- The current date, weekdays and holidays come from the time.ir calendar.
- The calendar page shows the month grid, official holidays and a month holidays panel. Selecting a day shows its holiday details and activities.
- Holiday validation for one-time events, join events and recurring events uses time.ir holidays. Recurring events skip holiday dates and return the `Holiday Found` warning.
- If time.ir is unreachable, the last cached calendar is used; if there is no cache at all, the app falls back to the bundled holiday CSV with locally computed Jalali dates.
- The action ID used for time.ir's yearly calendar page can be overridden with `TIMEIR_ACTION_ID`. Request timeout can be tuned with `TIMEIR_TIMEOUT_MS` (default `12000`).

## Features

- **Auth** — local sign up / sign in / sign out with per-session tokens.
- **Dashboard** — today's schedule, upcoming activities, stats, pending invitations and quick actions.
- **Calendar** — real Jalali calendar with time.ir official holidays, month holidays panel, per-day details and ICS backup import/export.
- **Calendar backup** — export your schedule as an `.ics` file and import `.ics` files from Google Calendar, Apple Calendar or another UTrello backup. Events on holidays, overlapping events and recurring ICS events are skipped and listed in an import summary.
- **Tasks** — create, edit, delete and filter by date/time.
- **Events** — one-time events plus daily, weekly and monthly recurring events (holidays are skipped for recurring events).
- **Join events** — invite users, track guest responses and see an event in your schedule once a guest confirms.
- **Invitations** — accept or decline pending invitations (overlapping invitations are declined with an Overlap message).
- **Reports** — date-range and type-filtered timeline, grouped by day.
- **Bilingual & responsive** — English and Persian with full RTL layout; desktop sidebar, mobile bottom navigation and light/dark themes.

## Domain rules

- Dates use the real Jalali calendar with years starting at 1404 and `YYYY/MM/DD` keys. The web app uses real month lengths so its calendar matches time.ir; the C++ CLI remains on its original 360-day model.
- Weekdays are computed from 1404/01/01 (Friday); the week starts on Saturday.
- Times are whole hours from 0 to 23; durations are at least 1 hour and may run past midnight.
- One-time events and join events cannot be placed on time.ir holidays. Recurring events skip holiday dates and return a warning while still being created.
- Overlap is checked before holiday validation.
- Task, normal-event and periodic-event IDs are per user; join-event IDs are global.
- A join event appears in the host's schedule only after at least one guest confirms, and in each guest's schedule only after that guest confirms. Confirming with a time conflict removes the invitation and returns `Overlap`.

## API overview

All `/api/*` endpoints except `/api/health`, `/api/calendar`, `/api/holidays` and the auth endpoints expect `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout` | Authentication |
| `GET` | `/api/auth/me`, `/api/users` | Session and user list |
| `GET` | `/api/calendar?year=1405` | Normalized time.ir calendar for a year (includes today, month days and official holidays) |
| `GET` | `/api/holidays?year=1405` | Holiday date list for a year |
| `GET/POST/PUT/DELETE` | `/api/tasks`, `/api/tasks/:id` | Tasks |
| `GET/POST` | `/api/events` | One-time events |
| `GET/POST` | `/api/periodic-events` | Recurring events |
| `GET/POST` | `/api/join-events` | Join events |
| `GET` | `/api/invitations` | Pending invitations |
| `POST` | `/api/invitations/:id/confirm`, `/api/invitations/:id/reject` | Respond to invitations |
| `GET` | `/api/activities` | Activities in a date range (`from`, `to`, optional `type`) |
| `GET` | `/api/report` | Report (`from` optional, `to` required, optional `type`) |
| `GET` | `/api/backup/export` | Download all of the user's activities as an `.ics` file |
| `POST` | `/api/backup/import` | Import an `.ics` file (`{ "ics": "..." }` or raw `text/calendar`) |

Errors mirror the CLI messages: `Bad Request`, `Not Found`, `Permission Denied`, `Overlap`, `Holiday Found` and `Empty`, returned as `{ "error": "<message>" }`.
