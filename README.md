# ReadTrack

ReadTrack is a Chrome extension for reading timers, Pomodoro sessions, statistics, history, and settings. The extension is the only user-facing application. The Next.js app is an API backend and does not serve a dashboard.

## Workspace

- `apps/extension` — WXT, React, and Tailwind CSS extension.
- `apps/api` — Next.js App Router API.
- `packages/shared` — shared TypeScript types and Zod contracts.

## Requirements

- Node.js 20.9 or newer
- npm 9 or newer

## Development

Install workspace dependencies once from the repository root:

```sh
npm install
```

Run the extension or API in separate terminals:

```sh
npm run dev:extension
npm run dev:api
```

The extension's WXT development server uses port `3000`; the API uses `3001` so both can run at the same time. The API health endpoint is available at `http://localhost:3001/api/health`.

When `npm run dev:extension` is running, WXT writes the development extension to `apps/extension/.output/chrome-mv3-dev`. Load that directory from `chrome://extensions` with Developer mode enabled. Production builds are written to `apps/extension/.output/chrome-mv3`.

Build either workspace with `npm run build:extension` or `npm run build:api`.

## Architecture notes

- Timer logic will use persisted timestamps and Chrome Alarms; React rendering will not be the timer's source of truth.
- The service worker owns extension-wide timer events and recovery. Popup and extension pages are views over shared extension state.
- Next.js Route Handlers will validate inputs and derive the user identity from authenticated server context.
- PostgreSQL and Prisma, authentication, and session/statistics endpoints are planned phases and are not configured yet.
