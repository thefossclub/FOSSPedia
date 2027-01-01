# FOSSPedia Quiz System

A scheduled live quiz platform built with Next.js.
Organisers create quizzes with a start/end window, participants take part while the window is open,
and results, correct answers, and leaderboards are hidden until the quiz closes.

---

## Features

- **Email/password authentication** using bcrypt and signed HTTP-only JWT session cookies.
- **Email verification**: new email/password accounts must confirm a 6-digit code (10-minute expiry, single use, 5 attempts, resend limited to 1/min and 5/hour) before they can log in. GitHub/Google sign-ins are verified by the provider.
- **GitHub and Google sign-in** (optional) on `/login` and `/register`, linking to an existing account when the provider has verified the same email.
- **Role-based access**: the first registered user becomes an admin, and non-admins are redirected away from `/admin`.
- **Time-based quiz lifecycle**: quizzes are scheduled in IST (UTC+5:30), derive `UPCOMING`/`LIVE`/`ENDED` phases, and can be placed in `ARCHIVED` once complete.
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

Copy `.env.example` to `.env` in the project root and set:

```env
DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/fosspedia?schema=public"
AUTH_SECRET="replace-with-a-long-random-string"
AUTH_GITHUB_ID=""
AUTH_GITHUB_SECRET=""
AUTH_GOOGLE_ID=""
AUTH_GOOGLE_SECRET=""
SEED_ADMIN_EMAIL="admin@example.com"
SEED_ADMIN_PASSWORD="admin12345"
SEED_ADMIN_NAME="Quiz Admin"
```

Generate a strong secret with:

```bash
bun -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

For Supabase, use the direct connection string (port `5432`) instead of the pooled connection string when running `bun run db:push`.

### 3. Start PostgreSQL, generate the Prisma client, and push the schema

Pick one database option:

- **Docker Compose (local default):** Start PostgreSQL 17 with `compose.yaml`. If another service already uses port `5432`, set `POSTGRES_PORT` (for example `POSTGRES_PORT=5433`) in `.env` and update the port in `DATABASE_URL` to match.

  ```bash
  docker compose up -d --wait
  ```

  Stop the container and keep your data with `docker compose down`. Use `docker compose down -v` only when you want to wipe the local database volume (you will need to re-run `bun run db:push` and `bun run seed` afterward).

- **Native local PostgreSQL:** Point `DATABASE_URL` in `.env` at your existing local server (for example `postgresql://user:password@localhost:5432/fosspedia?schema=public`).
- **Supabase:** Uncomment the Supabase direct URL in `.env.example` (port `5432`) and paste your project password and ref.

Generate the Prisma client first. This step does not need a running database, and `typecheck` and `build` require it on a fresh clone.

```bash
bun run db:generate
```

Once `DATABASE_URL` points to a running PostgreSQL database, push the schema:

```bash
bun run db:push
```

This repository has no `prisma/migrations/` directory and applies schema changes with `bun run db:push`.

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

### 7. GitHub and Google sign-in (optional)

Both `/login` and `/register` show **Sign in with GitHub** and **Sign in with Google** buttons once the matching environment variables are set.

#### GitHub

1. Go to <https://github.com/settings/developers> and create an OAuth app.
2. Set the **Authorization callback URL** to `<your-origin>/api/auth/github/callback` (local: `http://localhost:3000/api/auth/github/callback`).
3. Copy the client id and the generated client secret into `.env` as `AUTH_GITHUB_ID` and `AUTH_GITHUB_SECRET`, then restart the dev server.
4. For production, add the production callback URL to the same app or register a second app.

#### Google

1. Open <https://console.cloud.google.com> and pick (or create) a project.
2. Configure the **OAuth consent screen** (External, add your test users).
3. Under **APIs and Services -> Credentials**, create an **OAuth client ID** of type **Web application**.
4. Add the authorized redirect URI `<your-origin>/api/auth/google/callback` (local: `http://localhost:3000/api/auth/google/callback`).
5. Put the client id and client secret into `.env` as `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`, then restart the dev server.

Account linking rules (both providers):

- A provider identity is stored per provider account, so repeated sign-ins reuse the same user instead of creating duplicates.
- An existing local account is linked only when the provider reports the same email as **verified**, which proves inbox ownership. Existing profile fields and the password are never changed.
- Without a verified email the sign-in fails safely and nothing is written.
- New users get the provider display name and avatar. OAuth sign-ins never create admin accounts.

---

## Automated checks

Run the repo checks before changing code or validating a release. On a fresh clone, run `bun run db:generate` before `typecheck` and `build`.

```bash
bun run lint
bun run typecheck
bun run test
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
- **Times look off by a few hours** — all quiz windows are entered and displayed in IST (UTC+5:30).
- **No quizzes on the dashboard** — only `PUBLISHED` quizzes appear for participants. Publish a quiz in the admin console or run `bun run seed`.
- **Admin pages redirect to `/dashboard`** — only the admin role is permitted inside `/admin`.

---

## Contributors
