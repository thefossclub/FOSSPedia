# FossPedia Quiz System

A scheduled live quiz platform built with Next.js.
Organisers create quizzes with a start/end window, participants take part while the window is open,
and results, correct answers, and leaderboards are hidden until the quiz closes.

---

## Features

- **Email/password authentication** using bcrypt and signed HTTP-only JWT session cookies.
- **Role-based access**: the first registered user becomes an admin, and non-admins are redirected away from `/admin`.
- **Time-based quiz lifecycle**: quizzes are scheduled in IST (UTC+5:30) and displayed to participants in their browser's local timezone (with the zone label), derive `UPCOMING`/`LIVE`/`ENDED` phases, and can be placed in `ARCHIVED` once complete.
- **Participant flow**: start or resume an attempt, autosave answers, show a live countdown, and auto-submit when the timer expires.
- **Result gating**: scores, ranks, per-question feedback, and correct answers remain hidden until the quiz window closes.
- **Leaderboard**: a per-quiz leaderboard and a global leaderboard, with automatic polling and result release checks.
- **Admin console**: create/edit quizzes, [or directly import (format) ](https://github.com/thefossclub/FOSSPedia/blob/main/example/quiz.json) and manage questions/options, reorder items, validate before publishing, and monitor live participation in a poll-based admin panel.
- **Live monitor**: polls every 4 seconds and shows participant, submitted, in-progress, and recent-activity counters plus the current top scores.

## Tech stack

| Layer        | Choice                                |
| ------------ | ------------------------------------- |
| Framework    | Next.js 15 / App Router               |
| UI           | React 19 + Tailwind CSS               |
| Database     | PostgreSQL via Prisma                 |
| Auth         | `bcryptjs` + `jose` session tokens    |
| Live polling | SWR and server-side polling endpoints |
| Validation   | Zod                                   |

---

## Prerequisites

- Node.js 18.18+ or newer (or Bun 1.1+)
- Bun
- A PostgreSQL database connection (local Postgres, Docker, or Supabase)

---

## Setup

### 1. Install dependencies

```bash
bun install
```

### 2. Configure environment variables

Create a `.env` file in the project root and set:

```env
DATABASE_URL="postgresql://user:password@host:5432/dbname?schema=public"
AUTH_SECRET="replace-with-a-long-random-string"
SEED_ADMIN_EMAIL="admin@example.com"
SEED_ADMIN_PASSWORD="admin12345"
SEED_ADMIN_NAME="Quiz Admin"
```

Generate a strong secret with:

```bash
bun -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

For Supabase, use the direct connection string (port `5432`) instead of the pooled connection string when running Prisma migrations or `db push`.

### 3. Create the database schema

```bash
bun run db:push
# or
bun run db:migrate
```

### 4. Seed demo data

```bash
bun run seed
```

This creates the default demo users and quizzes:

| Account             | Password      | Role    |
| ------------------- | ------------- | ------- |
| `admin@example.com` | `admin12345`  | `ADMIN` |
| `alice@example.com` | `password123` | `USER`  |
| `bob@example.com`   | `password123` | `USER`  |
| `carol@example.com` | `password123` | `USER`  |

The seeded content includes:

1. **FOSS Fundamentals — Demo (ended)** — an already closed published quiz with scores and leaderboard entries.
2. **Saturday Live Quiz — Demo (live now)** — a published quiz currently within its live window.
3. **Upcoming Saturday Quiz — Demo** — a draft quiz scheduled for the next Saturday window.

> The seed script is idempotent: it removes and recreates demo quiz data by title.

### 5. Inspect the database

```bash
bun run db:studio
```

### 6. Run the app

```bash
bun dev
```

Then open http://localhost:3000.

For a production-style check:

```bash
bun run build
bun run start
```

---

## Automated checks

Run the repo checks before changing code or validating a release:

```bash
bun run lint
bun run typecheck
bun run build
```

Optional development checks:

```bash
bun run format:check
bun run db:studio
```

Expected result: no lint errors, no TypeScript errors, and a successful Next.js production build.

## Project structure

```bash
prisma/
  schema.prisma        # Prisma models for users, quizzes, questions, options, attempts, and answers
  seed.ts              # demo users and demo quiz data
src/
  app/
    api/               # auth, attempts, leaderboard, and admin/live API routes
    admin/             # admin console and server actions
    dashboard/         # participant dashboard
    quiz/[id]/         # quiz-taking and results pages
    leaderboard/       # leaderboard view
  components/          # shared UI such as countdown, quiz runner, and live monitor
  lib/                 # auth, jwt, quiz phase helpers, validation, leaderboard, and live snapshot logic
  middleware.ts        # route protection and admin-only gating
```

## Troubleshooting

- **`AUTH_SECRET environment variable is required in production`** — add `AUTH_SECRET` to `.env` before deploying.
- **`Can't reach database server`** — confirm `DATABASE_URL` points to the direct Postgres connection and not a pooler endpoint.
- **Times look off by a few hours** — admins enter and view quiz windows in IST (UTC+5:30), while participant pages convert them to your browser's local timezone. Check the zone label next to the timestamp (or hover for the full timezone name).
- **No quizzes on the dashboard** — only `PUBLISHED` quizzes appear for participants. Publish a quiz in the admin console or run `bun run seed`.
- **Admin pages redirect to `/dashboard`** — only the admin role is permitted inside `/admin`.

---

## Contributors
