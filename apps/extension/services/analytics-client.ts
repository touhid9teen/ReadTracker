import type { AnalyticsRange } from "@readtrack/shared";
import { browser } from "wxt/browser";
import { AUTH_TOKEN_STORAGE_KEY } from "./auth-client";
import { API_BASE_URL } from "./api-base-url";

export interface ReadingAnalytics {
  range: AnalyticsRange;
  timeZone: string;
  totalReadingSeconds: number;
  totalSessions: number;
  currentStreakDays: number;
  dailyGoalMinutes: number;
  days: Array<{
    date: string;
    label: string;
    readingSeconds: number;
    sessionCount: number;
  }>;
}

export async function getReadingAnalytics(range: AnalyticsRange): Promise<ReadingAnalytics> {
  const stored = await browser.storage.local.get(AUTH_TOKEN_STORAGE_KEY);
  const token = stored[AUTH_TOKEN_STORAGE_KEY];
  if (typeof token !== "string") throw new Error("Sign in to load account statistics.");

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const params = new URLSearchParams({ range, timeZone });
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/analytics?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error("Could not reach the ReadTrack API.");
  }

  if (response.status === 401) throw new Error("Your sign-in expired. Please sign in again.");
  if (!response.ok) throw new Error("Could not load reading statistics.");
  return (await response.json()) as ReadingAnalytics;
}
