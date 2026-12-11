# ReadTrack

ReadTrack is a Chrome extension for reading timers, Pomodoro sessions, statistics, history, and settings. The extension is the only user-facing application. The Next.js app is an API backend and does not serve a dashboard.

## Workspace

- `apps/extension` — WXT, React, and Tailwind CSS extension.
- `apps/api` — Next.js App Router API.
- `packages/shared` — shared TypeScript types and Zod contracts.

## Requirements

- Node.js 20.19 or newer, or Node.js 22.12 or newer
- npm 9 or newer
- Docker Compose for the local PostgreSQL service

## Development

Install workspace dependencies once from the repository root:

```sh
npm install
```

For a local PostgreSQL database, copy the API environment template and start PostgreSQL:

```sh
cp apps/api/.env.example apps/api/.env
cd apps/api
npx auth secret
cd ../..
docker compose up -d postgres
npm run db:migrate --workspace @readtrack/api
```

Configure Google and GitHub OAuth applications and put their credentials in `apps/api/.env` (`AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_GITHUB_ID`, and `AUTH_GITHUB_SECRET`). For local development, use `http://localhost:3001/api/auth/callback/google` or `http://localhost:3001/api/auth/callback/github` as the corresponding provider callback URL.

Load the extension from `apps/extension/.output/chrome-mv3-dev`, open its popup DevTools, and run `chrome.identity.getRedirectURL()`. Copy the returned URL into `AUTH_EXTENSION_REDIRECT_URL`, then restart the API. The extension's Account view uses Google/GitHub OAuth for both sign-in and first-time account creation; ReadTrack does not accept or store passwords. Extension bearer tokens expire after 24 hours.

Signed-in extensions sync completed timer, stopwatch, and Pomodoro sessions to `POST /api/reading-sessions`; `GET /api/reading-sessions` returns the signed-in user's paginated history. Pending sessions retry when the popup opens while the API is available.

`GET /api/analytics?range=7d&timeZone=Asia%2FDhaka` returns daily totals for a 7, 30, or 90 day range, plus session count, current streak, and daily goal. The extension displays these account statistics in its Statistics tab and uses local session data while signed out or offline.

`GET /api/settings` and `PATCH /api/settings` read and update the authenticated user's daily goal, Pomodoro durations, notification preference, and time zone. The extension saves settings locally and queues account sync if the API is temporarily unavailable.

Stop PostgreSQL with `docker compose down`; its named volume keeps the local database for the next run.

Prisma Client is generated automatically when starting, building, or typechecking the API. Use `npm run db:studio --workspace @readtrack/api` to inspect local data.

Run the extension or API in separate terminals:

```sh
npm run dev:extension
npm run dev:api
```

The extension's WXT development server uses port `3000`; the API uses `3001`. All extension services share `WXT_API_BASE_URL`, which defaults to `http://localhost:3001` during development. The API health endpoint is available at `http://localhost:3001/api/health`; the database readiness check is `http://localhost:3001/api/health/ready`.

When `npm run dev:extension` is running, WXT writes the development extension to `apps/extension/.output/chrome-mv3-dev`. Load that directory from `chrome://extensions` with Developer mode enabled. Production builds are written to `apps/extension/.output/chrome-mv3`.

Build either workspace with `npm run build:extension` or `npm run build:api`.

## Chrome Web Store release preparation

Deploy the Next.js API to an HTTPS origin with PostgreSQL first. Set the API's `AUTH_URL` to that origin, configure production OAuth callbacks as `https://YOUR_API_ORIGIN/api/auth/callback/google` and `/api/auth/callback/github`, and set the matching provider secrets in the API environment.

The API has a standalone Next.js Docker image for self-hosting:

```sh
npm run db:deploy --workspace @readtrack/api
docker build -f apps/api/Dockerfile -t readtrack-api .
docker run --env-file apps/api/.env -p 3001:3001 readtrack-api
```

Before starting the container, set `DATABASE_URL` to a production PostgreSQL URL and configure `AUTH_SECRET`, `AUTH_URL`, Google/GitHub credentials, and the published extension redirect URL in the runtime environment. The database migration command must use the same production `DATABASE_URL` as the API.

Create `apps/extension/.env.production.local` with the public API origin:

```dotenv
WXT_API_BASE_URL="https://YOUR_API_ORIGIN"
```

Then package the Chrome extension with `npm run package:extension`. WXT uses this value both in the extension's API client and in the generated `host_permissions`; release builds refuse a localhost or non-HTTPS API origin. The package is written under `apps/extension/.output/`.

After the Chrome Web Store assigns the extension ID, set the API's `AUTH_EXTENSION_REDIRECT_URL` to the value returned by `chrome.identity.getRedirectURL()` for that published extension. The OAuth provider callback points to the API; this extension redirect is the final handoff back to Chrome.

## Architecture notes

- The extension service worker owns timer actions and persists its state, laps, and recent sessions in `chrome.storage.local`.
- Countdown and Pomodoro deadlines use Chrome Alarms and are recovered when the service worker starts. Stopwatch elapsed time is calculated from persisted timestamps, so it continues while the popup is closed.
- Only one timer can run at a time. Pomodoro focus and break transitions can notify through Chrome notifications.
- The popup owns all user-facing screens. The Next.js app is an API backend only.
- Auth.js OAuth, reading-session sync/history, analytics, and per-user settings are served by authenticated Route Handlers.
- The extension keeps timers and recent sessions locally, then syncs sessions and settings to PostgreSQL when the user is signed in and the API is available.
