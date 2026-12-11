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
npm run db:migrate --workspace @readtrack/api -- --name init
```

The extension's Account view supports registration and sign-in against the local API. Extension bearer sessions expire after 24 hours.

Stop PostgreSQL with `docker compose down`; its named volume keeps the local database for the next run.

Prisma Client is generated automatically when starting, building, or typechecking the API. Use `npm run db:studio --workspace @readtrack/api` to inspect local data.

Run the extension or API in separate terminals:

```sh
npm run dev:extension
npm run dev:api
```

The extension's WXT development server uses port `3000`; the API uses `3001` so both can run at the same time. The extension Account view currently connects to `http://localhost:3001`, so keep the API and PostgreSQL service running while signing in during development. Configure the deployed API origin and extension host permission before publishing. The API applies PostgreSQL-backed limits of 10 login attempts per IP every 15 minutes and 5 registrations per IP per hour; deployed reverse proxies must provide a sanitized `X-Forwarded-For` or `X-Real-IP` header. The API health endpoint is available at `http://localhost:3001/api/health`; the database readiness check is `http://localhost:3001/api/health/ready`.

When `npm run dev:extension` is running, WXT writes the development extension to `apps/extension/.output/chrome-mv3-dev`. Load that directory from `chrome://extensions` with Developer mode enabled. Production builds are written to `apps/extension/.output/chrome-mv3`.

Build either workspace with `npm run build:extension` or `npm run build:api`.

## Architecture notes

- The extension service worker owns timer actions and persists its state, laps, and recent sessions in `chrome.storage.local`.
- Countdown and Pomodoro deadlines use Chrome Alarms and are recovered when the service worker starts. Stopwatch elapsed time is calculated from persisted timestamps, so it continues while the popup is closed.
- Only one timer can run at a time. Pomodoro focus and break transitions can notify through Chrome notifications.
- The popup's History view and today's reading total use locally saved sessions. Statistics and cloud sync will be connected in later phases.
- Next.js Route Handlers will validate inputs and derive the user identity from authenticated server context.
- PostgreSQL, Prisma, and Auth.js are configured in `apps/api`; `User`, `ReadingSession`, and `UserSettings` form the initial schema. Reading-session APIs and cloud sync are later phases.
