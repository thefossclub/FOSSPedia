### Manual test plan

Use two browsers (or one normal + one private window) so you can be an admin and a participant at the same time. Admins enter and view times in IST (UTC+5:30), while participant-facing pages display them in the browser's local timezone with the zone label (hover for the full IANA timezone name). Seeded demo quizzes assume IST (for example, the draft quiz scheduled for Saturday 18:00 IST), so their displayed times will shift if you test under a different browser timezone (e.g., via DevTools Sensors).

#### 1. Authentication

1. Open `/register` and create a new account. If no user exists yet, the first registration becomes the admin.
2. You are redirected to `/dashboard` after registration.
3. Log out from the header, then log back in at `/login`.
4. Try a wrong password and confirm the login error message is shown.
5. Visit `/dashboard` while logged out and confirm you are redirected to `/login`.
6. Visit `/admin` while logged in as a regular user and confirm you are redirected to `/dashboard`.

#### 1a. GitHub sign-in (requires `AUTH_GITHUB_ID` and `AUTH_GITHUB_SECRET`, see README)

1. Open `/login` and click **Sign in with GitHub**, then authorize the app on GitHub. Confirm you land on `/dashboard` with a session.
2. Sign out and repeat the flow. Confirm the same user is signed in and no duplicate `User` or `OAuthAccount` row appears (`bun run db:studio`).
3. Cancel the authorization on GitHub. Confirm you return to `/login` with a message like “GitHub sign-in was cancelled.”
4. Register an email/password account, sign out, then sign in with a GitHub account whose verified email matches it. Confirm the existing account is linked, its name and password are unchanged, and password login still works.
5. Remove the env variables and click the button again. Confirm a configuration error is shown.

#### 1b. Google sign-in (requires `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`, see README)

1. Open `/register` and click **Sign in with Google**, then pick an account. Confirm you land on the dashboard with a session and the Google display name.
2. Sign out and sign in again with Google. Confirm the same user is reused and no duplicate rows appear.
3. Cancel on the Google consent screen. Confirm a cancellation message is shown.
4. Sign in with a Google account whose verified email matches an existing local account. Confirm the local account is linked and its password still works.

#### 2. Participate in a live quiz

1. Log in as `alice@example.com` / `password123`.
2. On `/dashboard`, under **Live now**, click **Start quiz** on the seeded **Saturday Live Quiz — Demo**.
3. Answer a few questions and confirm selections persist after a refresh.
4. Confirm the sticky timer countdown updates while the page is open.
5. Submit the quiz and confirm the flow lands on the results page.
6. Before the quiz closes, ensure the page says results are hidden until the window closes and no score is displayed yet.
7. Re-open the same quiz from the dashboard and confirm the app blocks a second submission with a message like “You have already submitted this quiz”.

#### 3. Results and leaderboard after the window closes

1. Log in as `alice@example.com`.
2. Open the **FOSS Fundamentals — Demo (ended)** quiz from **Past quizzes** → **See results**.
3. Verify the score, rank, per-question breakdown, explanations, and leaderboard all appear.
4. Open `/leaderboard` and confirm the section reflects the ended quiz leaderboard only.
5. Confirm the leaderboard refreshes automatically during the session.

#### 4. Admin console

1. Log in as `admin@example.com` / `admin12345` and open `/admin`.
2. Click **+ New quiz**, set a title and time window, and create it.
3. Add a question and confirm the app navigates to the question page.
4. Add at least two options, then mark one as correct. The badge should read **Exactly one correct answer**.
5. Reorder questions and options with the up/down controls and reload to confirm the order persists.
6. Try publishing a quiz when a question has fewer than two options or no single correct answer. Confirm the validation error is shown and publishing is blocked.
7. Publish a valid quiz and open the preview mode. Confirm the preview shows the participant-facing version.
8. Open the live monitor for the quiz and confirm the participant/submitted/in-progress/active counters and top-score table refresh every 4 seconds.
9. Confirm the indicator dot reads **Live · every 4s**.
10. Archive a completed quiz and confirm it still appears under **Past quizzes** for participants with results available.

#### 5. Access control and API protection

1. While logged in as a regular user, visit `/admin` and confirm redirect to `/dashboard`.
2. While logged out, visit `/admin` or `/dashboard` and confirm redirect to `/login`.
3. As a regular user, call the admin live API and expect `403`:

```bash
curl -i http://localhost:3000/api/admin/quizzes/<quizId>/live
# with a participant cookie -> HTTP/1.1 403
```

### Optional API smoke test (curl)

With the dev server running:

```bash
# Log in and store the session cookie
curl -s -c cookies.txt -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"alice@example.com","password":"password123"}'

# Who am I?
curl -s -b cookies.txt http://localhost:3000/api/me

# Start or resume a live attempt
curl -s -b cookies.txt -X POST http://localhost:3000/api/attempts \
  -H 'Content-Type: application/json' \
  -d '{"quizId":"<LIVE_QUIZ_ID>"}'

# Submit answers (questionId/optionId pairs)
curl -s -b cookies.txt -X POST http://localhost:3000/api/attempts/<ATTEMPT_ID>/submit \
  -H 'Content-Type: application/json' \
  -d '{"answers":[{"questionId":"<Q_ID>","optionId":"<OPTION_ID>"}]}'

# Global leaderboard
curl -s -b cookies.txt http://localhost:3000/api/leaderboard
```

Use Prisma Studio (`bun run db:studio`) if you need quiz IDs, question IDs, or option IDs quickly.

---

## API overview

| Method | Route                         | Purpose                                                         |
| ------ | ----------------------------- | --------------------------------------------------------------- |
| POST   | `/api/auth/register`          | Create an account; the first account becomes the admin.         |
| POST   | `/api/auth/login`             | Log in and set the session cookie.                              |
| POST   | `/api/auth/logout`            | Clear the session cookie.                                       |
| GET    | `/api/auth/github`            | Start the GitHub OAuth flow and redirect to GitHub.             |
| GET    | `/api/auth/github/callback`   | Finish the OAuth flow, then link or create the local user.      |
| GET    | `/api/auth/google`            | Start the Google OAuth flow and redirect to Google.             |
| GET    | `/api/auth/google/callback`   | Finish the OAuth flow, then link or create the local user.      |
| GET    | `/api/me`                     | Return the current session payload or `null`.                   |
| POST   | `/api/attempts`               | Start or resume an attempt for a quiz while it is live.         |
| GET    | `/api/leaderboard`            | Return the global leaderboard, or `?quizId=` for a single quiz. |
| POST   | `/api/attempts/:id/submit`    | Grade and submit the attempt.                                   |
| GET    | `/api/admin/quizzes/:id/live` | Return a live snapshot for the admin monitor; admins only.      |

## Current behavior to verify

- Attempts are created only while the quiz is `PUBLISHED` and the window is open.
- Answers autosave while the participant is taking the quiz and persist across refreshes.
- A submission is graded only when the user clicks submit; the API then returns `{ status: "SUBMITTED" }`.
- Result data and correct answers stay hidden until the quiz `endAt` time passes.
- The app accepts submissions up to 5 minutes after the window closes to allow a final grace-period submission.
- Only the admin role is allowed to access `/admin` and the admin live endpoint.

---

## Scripts

| Script                | What it does                                                                                        |
| --------------------- | --------------------------------------------------------------------------------------------------- |
| `bun dev`             | Start the local Next.js dev server.                                                                 |
| `bun run build`       | Run the production build.                                                                           |
| `bun run start`       | Serve the built app.                                                                                |
| `bun run lint`        | Run ESLint.                                                                                         |
| `bun run typecheck`   | Run the TypeScript checker.                                                                         |
| `bun run seed`        | Seed demo users and quiz data.                                                                      |
| `bun run db:push`     | Sync the Prisma schema to PostgreSQL.                                                               |
| `bun run db:migrate`  | Create and apply Prisma migrations (unused on `main`, which has no `prisma/migrations/` directory). |
| `bun run db:studio`   | Open Prisma Studio.                                                                                 |
| `bun run db:generate` | Generate the Prisma client. Run this before `typecheck` or `build` on a fresh clone.                |
