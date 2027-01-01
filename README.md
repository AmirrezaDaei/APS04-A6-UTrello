# UTrello

![C++20](https://img.shields.io/badge/C%2B%2B-20-blue)
![React](https://img.shields.io/badge/React-18-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-3c873a)
![Local-first](https://img.shields.io/badge/storage-local--first-6366f1)

**A bilingual, local-first planner for tasks, events, and shared plans.**

![UTrello dashboard](https://cdn.jsdelivr.net/gh/AmirrezaDaei/APS04-A6-UTrello@main/screenshots/dashboard.png)

UTrello is an Advanced Programming course project (Phase 2) that brings personal scheduling and shared plans into one workspace. It started as a C++20 command-line application with a strict scheduling domain and grew into a React + TypeScript web app with a real Jalali calendar, official holidays from [time.ir](https://www.time.ir/), a bilingual English/Persian interface with RTL support, and `.ics` calendar backup.

## Purpose

UTrello is built around four ideas:

- **One place for every kind of plan.** Tasks, one-time events, recurring routines, and group join events live on the same schedule.
- **Jalali-first planning.** The web app uses real Jalali month lengths, weekday calculations, and official Iranian holidays instead of treating dates as a generic 30-day grid.
- **Sensible scheduling rules.** Events cannot overlap, one-time events cannot be placed on official holidays, recurring events skip holidays, and shared events appear on a schedule only after confirmation.
- **Local ownership of data.** Accounts, sessions, tasks, and events are stored on the local machine. Calendar data can be imported from or exported to standard `.ics` files for Google Calendar, Apple Calendar, and other planners.

The project deliberately keeps two interfaces:

| Layer | Technology | Role |
| --- | --- | --- |
| CLI | C++20, `Makefile` | Original domain model and command-driven scheduling engine |
| Web frontend | React 18, TypeScript, Vite | Full interactive planner with calendar, reports, and responsive UI |
| Local API | Node.js, Express | Authentication, persistence, domain validation, ICS and time.ir integration |
| Storage | Local JSON | `web/data/db.json` and `web/data/timeir-cache.json` |

## Screenshots

> The screenshots below use a fictional demo dataset (`demo`, Sara, Nima, Parisa, and Erfan) created only to showcase the features. No personal calendar data is included. Images are served through jsDelivr from the repository's `screenshots/` folder.

### Sign in

![UTrello sign-in page](https://cdn.jsdelivr.net/gh/AmirrezaDaei/APS04-A6-UTrello@main/screenshots/auth.png)

### Dashboard and calendar

| Calendar month view | Day details and activities |
| :---: | :---: |
| ![Jalali calendar with holidays and activities](https://cdn.jsdelivr.net/gh/AmirrezaDaei/APS04-A6-UTrello@main/screenshots/calendar.png) | ![Day details modal with activities](https://cdn.jsdelivr.net/gh/AmirrezaDaei/APS04-A6-UTrello@main/screenshots/calendar-day.png) |

The dashboard shows today's schedule, the next 30 days, pending invitations, quick-create actions, and summary counts.

### Tasks and events

| Tasks | One-time events |
| :---: | :---: |
| ![Task management page](https://cdn.jsdelivr.net/gh/AmirrezaDaei/APS04-A6-UTrello@main/screenshots/tasks.png) | ![One-time events page](https://cdn.jsdelivr.net/gh/AmirrezaDaei/APS04-A6-UTrello@main/screenshots/events.png) |

| Recurring events | Reports |
| :---: | :---: |
| ![Daily, weekly, and monthly recurring events](https://cdn.jsdelivr.net/gh/AmirrezaDaei/APS04-A6-UTrello@main/screenshots/recurring-events.png) | ![Date-range and type-filtered report](https://cdn.jsdelivr.net/gh/AmirrezaDaei/APS04-A6-UTrello@main/screenshots/reports.png) |

### Shared plans

| Join events | Pending invitations |
| :---: | :---: |
| ![Join events with host, guests, and responses](https://cdn.jsdelivr.net/gh/AmirrezaDaei/APS04-A6-UTrello@main/screenshots/join-events.png) | ![Pending invitations with confirm and decline actions](https://cdn.jsdelivr.net/gh/AmirrezaDaei/APS04-A6-UTrello@main/screenshots/invitations.png) |

### Bilingual, themed, and responsive

| Persian RTL dark mode | Mobile layout |
| :---: | :---: |
| ![Persian RTL dashboard in dark theme](https://cdn.jsdelivr.net/gh/AmirrezaDaei/APS04-A6-UTrello@main/screenshots/dashboard-persian-dark.png) | ![Responsive mobile dashboard](https://cdn.jsdelivr.net/gh/AmirrezaDaei/APS04-A6-UTrello@main/screenshots/mobile-dashboard.png) |

## Features

### Accounts and dashboard

- Local sign up, sign in, and sign out with per-session bearer tokens.
- Data is scoped per user: tasks, one-time events, recurring events, and per-user IDs are isolated between accounts.
- Dashboard with today's date, today's schedule, upcoming activities, task/event/invitation stats, and quick actions for creating a task, event, or join event.
- Pending invitation callout and unread badge in the sidebar and notification bell.

### Jalali calendar and holidays

- Real Jalali calendar starting at 1404, with accurate month lengths (31 days for months 1-6, 30 for months 7-11, and 29/30 for Esfand).
- Official holidays fetched from time.ir and normalized to holiday-only events.
- Holiday cache in `web/data/timeir-cache.json`; falls back to the bundled CSV if time.ir is unreachable and no cache exists.
- Month grid with Saturday-first weeks, weekend highlighting, holiday markers, activity chips by type, and a holidays-in-this-month panel.
- Day modal with holiday/occasion details, all activities for that day, and quick "Add task"/"Add event" actions.
- Calendar backup: export the signed-in user's schedule as `.ics`, or import `.ics` files from Google Calendar, Apple Calendar, or another UTrello backup.
- Import summary reports the number of imported tasks/events and lists skipped items with reasons (`Overlap`, `Holiday Found`, `Unsupported Recurrence`, `Bad Request`).

### Tasks

- Create, edit, and delete tasks with title, optional description, date, and whole-hour time.
- Tasks are sorted chronologically and shown on the dashboard, calendar, and reports.
- Tasks do not block event scheduling (they are reminders/checklist items rather than time ranges).

### Events and recurring events

- One-time events with date, start hour, duration, title, and optional description.
- Daily, weekly, and monthly recurring events with a start date, end date, start hour, duration, and recurrence options.
- Weekly recurrence accepts one or more weekdays; monthly recurrence accepts a day of month (1-31).
- Overlaps are checked against all generated occurrences before creation.
- Holiday occurrences are skipped while the recurring event is still created; the web API returns a `Holiday Found` warning, and the UI shows a notice that holiday dates were skipped.

### Join events and invitations

- Invite one or more existing users to a join event with a fixed date and start/end hour.
- Pending invitations can be confirmed or declined from the Invitations page.
- A join event appears in a guest's schedule only after that guest confirms it.
- A host sees a hosted join event on their schedule once at least one guest confirms.
- Confirming an invitation that conflicts with an existing event or active join event removes the invitation, records the decline, and returns `Overlap`.
- Guest response status (pending, confirmed, declined) and confirmed guest count are shown on join event cards.

### Reports

- Date-range report with optional activity-type filter: all, task, event, recurring event, or join event.
- Activities are grouped by day and sorted by date, time, type priority, then ID.
- Recurring events appear as individual occurrences, and active join events appear on their scheduled date.

### Bilingual, themes, and responsiveness

- Full English and Persian UI with automatic right-to-left layout for Persian.
- Light and dark themes.
- Remembered language, theme, and session token in browser `localStorage`.
- Desktop sidebar navigation, mobile bottom navigation, and responsive layouts for calendar, task, invitation, and report views.
- Friendly, localized error messages for domain errors such as `Bad Request`, `Not Found`, `Permission Denied`, `Overlap`, `Holiday Found`, and `Empty`.

## Scheduling and domain rules

These rules are shared conceptually by the CLI and the web app:

| Rule | Behaviour |
| --- | --- |
| Date format | `YYYY/MM/DD` keys in the Jalali calendar, starting from 1404. |
| Calendar model | The web app uses real Jalali month lengths. The C++ CLI keeps its original simplified 360-day calendar (12 months of 30 days) for compatibility with the original assignment. |
| Weekdays | 1404/01/01 is Friday; the week starts on Saturday. |
| Time values | Whole hours from 0 to 23. |
| Durations | At least 1 hour. Event end time is `start_time + duration` and may pass midnight. Join events require `start_time < end_time`, both within 0-23. |
| Holidays | One-time events and join events cannot be placed on official holidays (`Holiday Found`). Recurring events skip holiday dates and report a warning. |
| Overlap | Checked before holiday validation. Existing events, recurring occurrences, and active join events block overlapping time ranges. Tasks do not block time. |
| Join event visibility | Host: visible after at least one guest confirms. Guest: visible after that guest confirms. Pending invitations are not yet on the schedule. |
| IDs | Tasks, one-time events, and recurring events use per-user numeric IDs. Join event IDs are global. |
| Report ordering | Date, then time, then priority (`periodic_event` → `event` → `join_event` → `task`), then ID. |
| Auth errors | Bad credentials return `Permission Denied`; unknown users return `Not Found`. |

## Web app quick start

Requirements: **Node.js 18 or newer** and npm.

```bash
cd web
npm install
npm run build
npm start
```

Open [http://localhost:8787](http://localhost:8787). The server serves the built frontend from `web/dist/` and exposes the API under `/api`.

For development with hot reload:

```bash
cd web
npm run dev
```

This starts the API on `http://localhost:8787` and Vite on `http://localhost:5173`; open the Vite URL. After changing frontend code for a production run, rebuild with `npm run build` and restart `npm start`.

The production server port can be changed with `PORT`:

```bash
PORT=9000 npm start
```

On first use, create a local account from the sign-in page. `web/data/db.json` is created automatically when the first change is saved. Delete that file to reset local users, sessions, tasks, and events.

## C++ CLI quick start

Requirements: a C++20 compiler (for example `g++`) and `make`.

```bash
make
./UTrello web/server/holidays.csv
```

The CLI reads one command per line from standard input. The holiday CSV must have a header row and rows in `day,month,year` format; the bundled `web/server/holidays.csv` can be used directly. The CLI keeps its users and activities in memory for the lifetime of the process and does not write a database file.

Example session:

```text
POST signup ? username "sara" password "demo1234"
POST task ? date 1405/10/11 time 9 title "Review PRs" description "Check the open pull requests"
POST event ? date 1405/10/11 start_time 10 duration 2 title "Team stand-up"
POST periodic_event ? start_date 1405/10/03 end_date 1405/10/11 start_time 8 duration 2 title "Lecture" type Weekly week_days Saturday,Monday
GET report ? to 1405/10/20 from 1405/10/01
POST logout ?
```

Commands follow the grammar `METHOD endpoint ? key value ...`. String values are wrapped in double quotes; numbers, dates, types, and comma-separated lists are unquoted. A successful command prints `OK`; reports print human-readable lines; errors print one of the domain error messages.

| Operation | Command format |
| --- | --- |
| Sign up | `POST signup ? username "name" password "pass"` |
| Log in / log out | `POST login ? username "name" password "pass"` / `POST logout ?` |
| Add task | `POST task ? date YYYY/MM/DD time H title "Title" [description "Text"]` |
| Edit task | `PUT task ? task_id N [date YYYY/MM/DD] [time H] [title "Title"] [description "Text"]` |
| Delete task | `DELETE task ? task_id N` |
| Add one-time event | `POST event ? date YYYY/MM/DD start_time H duration D title "Title" [description "Text"]` |
| Add recurring event | `POST periodic_event ? start_date YYYY/MM/DD end_date YYYY/MM/DD start_time H duration D title "Title" type Daily\|Weekly\|Monthly [week_days Saturday,Monday] [day N] [description "Text"]` |
| Add join event | `POST join_event ? guests "sara,nima" date YYYY/MM/DD start_time H end_time H title "Title" [description "Text"]` |
| List invitations | `GET join_event ?` |
| Confirm / reject invitation | `POST confirm_join_event ? invitation_id N` / `POST reject_join_event ? invitation_id N` |
| Report | `GET report ? to YYYY/MM/DD [from YYYY/MM/DD] [type task\|event\|periodic_event\|join_event]` |

Useful `Makefile` targets: `make` (build), `make run` (runs `./UTrello holidays.csv`, so place that file in the project root), and `make clean` (remove `build/` and the executable).

## Web API overview

All `/api/*` endpoints except `/api/health`, `/api/calendar`, `/api/holidays`, and the auth endpoints expect `Authorization: Bearer <token>`. JSON request bodies use `Content-Type: application/json`. Errors are returned as `{ "error": "<domain message>" }` with an HTTP status code.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Server health check |
| `POST` | `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout` | Local authentication |
| `GET` | `/api/auth/me` | Current signed-in user |
| `GET` | `/api/users` | List usernames (for choosing join-event guests) |
| `GET` | `/api/calendar?year=1405` | Normalized time.ir calendar: months, weekdays, holidays, today |
| `GET` | `/api/holidays?year=1405` | Holiday date list for a year |
| `GET` | `/api/tasks` | List user's tasks sorted by date and time |
| `POST` | `/api/tasks` | Create a task `{ date, time, title, description }` |
| `PUT` / `DELETE` | `/api/tasks/:id` | Edit or delete a task |
| `GET` / `POST` | `/api/events` | List or create one-time events |
| `GET` / `POST` | `/api/periodic-events` | List or create recurring events |
| `GET` / `POST` | `/api/join-events` | List join events or create one with `guests` |
| `GET` | `/api/invitations` | Pending invitations for the current user |
| `POST` | `/api/invitations/:id/confirm`, `/api/invitations/:id/reject` | Respond to an invitation |
| `GET` | `/api/activities` | Activities in a range (`from`, `to`, optional `type`) |
| `GET` | `/api/report` | Report (`to` required; optional `from`, `type`) |
| `GET` | `/api/backup/export` | Download the user's activities as an `.ics` file |
| `POST` | `/api/backup/import` | Import `.ics` via `{ "ics": "..." }` or raw `text/calendar` |

Activity types are `task`, `event`, `periodic_event`, and `join_event`.

## Configuration and data files

| Setting / file | Default / location | Notes |
| --- | --- | --- |
| `PORT` | `8787` | Port for `npm start` / the local API |
| `TIMEIR_TIMEOUT_MS` | `12000` | Timeout for time.ir requests |
| `TIMEIR_ACTION_ID` | Built-in ID | Override if time.ir changes its yearly calendar action ID |
| `web/data/db.json` | Created on first write | Users, sessions, tasks, events, recurring events, join events; ignored by git |
| `web/data/timeir-cache.json` | Created automatically | Cached time.ir holidays; ignored by git |
| `web/server/holidays.csv` | Tracked | Offline fallback holiday list in `day,month,year` format |
| `web/dist/` | Build output | Generated by `npm run build`; ignored by git |
| `web/node_modules/` | Installed dependencies | Ignored by git |
| Browser `localStorage` | Per browser | Session token (`utrello.session`), language (`utrello.lang`), theme |

## Calendar backup: Google Calendar and Apple Calendar

UTrello integrates with external calendars through standard `.ics` files:

- **Export:** `/api/backup/export` (or the Export button on the Calendar page) downloads all of the user's activities with `Asia/Tehran` timestamps and `X-UTRELLO-TYPE` metadata so a UTrello export can be re-imported cleanly.
- **Import:** `/api/backup/import` (or the Import button on the Calendar page) accepts `.ics` files from Google Calendar, Apple Calendar, or another UTrello instance. All-day entries become tasks at 09:00; timed entries become events with a duration; recurring rules (`RRULE`) are skipped and reported as `Unsupported Recurrence`; entries that overlap existing events or fall on official holidays are skipped and listed in the import summary.

This is file-based import/export, not a live two-way Google Calendar sync, and no Google account credentials are requested or stored.

## Privacy and repository hygiene

- The web app is local-first: no telemetry, cloud database, or external account service is included.
- Local database files, holiday caches, `node_modules`, build output, and all `.ics` calendar files are ignored by `.gitignore`.
- Assignment description PDFs are kept out of the repository as well; use this README as the project documentation.
- The screenshots in this README were captured from the seeded demo database, not from a real user's calendar.
- Local authentication is intended for a trusted personal machine: passwords are stored in the local JSON database without production-grade hashing, and the Express server is a development/course server rather than a hardened internet deployment.

## Project structure

```text
.
├── include/                     # C++20 headers (activity, task, event, date, time, user, system, CLI)
│   └── cli/                     # Tokenizer, command parser, router, argument schemas
├── src/                         # C++20 implementation
│   └── cli/                     # CLI parsing and routing implementation
├── web/
│   ├── src/                     # React + TypeScript frontend
│   │   ├── components/          # Modals, layout, date picker, activity item, toast, inputs
│   │   ├── pages/               # Auth, Dashboard, Calendar, Tasks, Events, JoinEvents, Invitations, Reports
│   │   ├── AppContext.tsx       # Session, navigation, theme, refresh state
│   │   ├── CalendarContext.tsx  # Jalali calendar/holiday loading
│   │   ├── i18n.tsx             # English/Persian translations and RTL direction
│   │   ├── api.ts               # Fetch wrapper and typed API client
│   │   ├── date.ts              # Jalali date helpers
│   │   └── types.ts             # Shared frontend types
│   ├── server/
│   │   ├── index.mjs            # Express API, auth, domain rules, backup endpoints
│   │   ├── jalali.mjs           # Jalali date arithmetic
│   │   ├── timeir.mjs           # time.ir fetch, normalization, cache, fallback
│   │   ├── ics.mjs              # ICS export and import parser
│   │   └── holidays.csv         # Offline holiday fallback
│   ├── data/                    # Runtime-only local data (gitignored)
│   ├── dist/                    # Vite build output (gitignored)
│   ├── package.json
│   └── README.md                # Additional web implementation notes
├── screenshots/                 # README screenshots served via jsDelivr
├── Makefile                     # C++20 build targets
├── .gitignore
└── README.md
```

## Limitations and notes

- The C++ CLI is the original command-driven engine with an in-memory session and simplified 360-day dates; the web app is the recommended full planner and uses real Jalali dates.
- Recurring `.ics` rules (`RRULE`) are not imported; they are listed in the import summary as unsupported.
- The web UI includes full task editing; one-time and recurring events, join events, and invitations are created and listed in the UI, while editing/deleting those entities is not exposed as web UI actions.
- Holidays are fetched from time.ir when possible. If time.ir is unavailable, the cached calendar or bundled fallback CSV is used, and the calendar indicates the data source.
- The project has no production deployment configuration, OAuth login, password reset, or real-time multi-device sync.
