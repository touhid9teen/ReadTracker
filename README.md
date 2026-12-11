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

- The extension service worker owns timer actions and persists its state, laps, and recent sessions in `chrome.storage.local`.
- Countdown and Pomodoro deadlines use Chrome Alarms and are recovered when the service worker starts. Stopwatch elapsed time is calculated from persisted timestamps, so it continues while the popup is closed.
- Only one timer can run at a time. Pomodoro focus and break transitions can notify through Chrome notifications.
- The popup's History view and today's reading total use locally saved sessions. Statistics and cloud sync will be connected in later phases.
- Next.js Route Handlers will validate inputs and derive the user identity from authenticated server context.
- PostgreSQL and Prisma, authentication, and session/statistics endpoints are planned phases and are not configured yet.
