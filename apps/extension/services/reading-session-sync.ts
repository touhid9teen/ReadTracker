import { browser } from "wxt/browser";
import type { StoredReadingSession } from "./timer-state";
import { API_BASE_URL } from "./api-base-url";

const BATCH_SIZE = 50;
const PAGE_SIZE = 100;
const MAX_HISTORY_ITEMS = 500;

interface ApiReadingSession {
  id: string;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  mode: StoredReadingSession["mode"];
}

interface ReadingSessionsPage {
  sessions: ApiReadingSession[];
  nextCursor: string | null;
}

export async function syncAndLoadReadingSessions(
  token: string,
  localSessions: StoredReadingSession[],
): Promise<StoredReadingSession[]> {
  try {
    await syncLocalSessions(token, localSessions);
  } catch {
    // History can still be loaded from the API while pending local sessions retry on the next popup open.
  }

  const sessions: ApiReadingSession[] = [];
  let cursor: string | null = null;
  do {
    const params = new URLSearchParams({ limit: String(PAGE_SIZE) });
    if (cursor) params.set("cursor", cursor);
    const page = await request<ReadingSessionsPage>(`/api/reading-sessions?${params}`, token);
    sessions.push(...page.sessions.slice(0, MAX_HISTORY_ITEMS - sessions.length));
    cursor = sessions.length >= MAX_HISTORY_ITEMS ? null : page.nextCursor;
  } while (cursor);

  return sessions.map((session) => ({
    id: session.id,
    startedAtMs: new Date(session.startedAt).getTime(),
    endedAtMs: new Date(session.endedAt).getTime(),
    durationSeconds: session.durationSeconds,
    mode: session.mode,
  }));
}

async function syncLocalSessions(token: string, sessions: StoredReadingSession[]) {
  const storageKey = "readtrack.synced-session-ids";
  const stored = await browser.storage.local.get(storageKey);
  const syncedIds = new Set(Array.isArray(stored[storageKey]) ? stored[storageKey] as string[] : []);
  const pending = sessions.filter((session) => !syncedIds.has(session.id)).reverse();

  for (let offset = 0; offset < pending.length; offset += BATCH_SIZE) {
    const batch = pending.slice(offset, offset + BATCH_SIZE);
    await request<{ accepted: number }>("/api/reading-sessions", token, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessions: batch.map((session) => ({
          id: session.id,
          startedAt: new Date(session.startedAtMs).toISOString(),
          endedAt: new Date(session.endedAtMs).toISOString(),
          durationSeconds: session.durationSeconds,
          mode: session.mode,
        })),
      }),
    });

    for (const session of batch) syncedIds.add(session.id);
    await browser.storage.local.set({ [storageKey]: [...syncedIds].slice(-1_000) });
  }
}

async function request<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: { ...init.headers, Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error("Could not reach the ReadTrack API.");
  }
  if (!response.ok) throw new Error(`Reading session request failed (${response.status}).`);
  return (await response.json()) as T;
}
