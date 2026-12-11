import { userSettingsSchema, type UserSettingsInput } from "@readtrack/shared";
import { browser } from "wxt/browser";
import { AUTH_TOKEN_STORAGE_KEY } from "./auth-client";
import { USER_SETTINGS_STORAGE_KEY } from "./timer-state";
import { API_BASE_URL } from "./api-base-url";

export const DEFAULT_USER_SETTINGS: UserSettingsInput = {
  dailyGoalMinutes: 180,
  pomodoroDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  notificationsEnabled: true,
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
};

export interface UserSettingsResult {
  settings: UserSettingsInput;
  synced: boolean;
}

export async function readLocalUserSettings(userId: string | null = null): Promise<UserSettingsInput> {
  const storageKey = getUserSettingsStorageKey(userId);
  const stored = await browser.storage.local.get(storageKey);
  const parsed = userSettingsSchema.safeParse(stored[storageKey]);
  return parsed.success ? parsed.data : DEFAULT_USER_SETTINGS;
}

export async function loadUserSettings(token: string | null, userId: string | null): Promise<UserSettingsResult> {
  const storageKey = getUserSettingsStorageKey(userId);
  const localSettings = await readLocalUserSettings(userId);
  await browser.storage.local.set({ [USER_SETTINGS_STORAGE_KEY]: localSettings });
  if (!token) return { settings: localSettings, synced: false };

  const pendingKey = getPendingSyncKey(userId);
  const pending = await browser.storage.local.get(pendingKey);
  const pendingSettings = userSettingsSchema.safeParse(pending[pendingKey]);
  if (pendingSettings.success) {
    try {
      const result = await updateRemoteSettings(token, pendingSettings.data);
      await browser.storage.local.set({ [storageKey]: result, [USER_SETTINGS_STORAGE_KEY]: result, [pendingKey]: null });
      return { settings: result, synced: true };
    } catch {
      return { settings: localSettings, synced: false };
    }
  }

  try {
    const result = await request<{ settings: UserSettingsInput }>("/api/settings", token);
    const parsed = userSettingsSchema.safeParse(result.settings);
    if (!parsed.success) return { settings: localSettings, synced: false };
    await browser.storage.local.set({ [storageKey]: parsed.data, [USER_SETTINGS_STORAGE_KEY]: parsed.data });
    return { settings: parsed.data, synced: true };
  } catch {
    return { settings: localSettings, synced: false };
  }
}

export async function saveUserSettings(
  settings: UserSettingsInput,
  token: string | null,
  userId: string | null,
): Promise<UserSettingsResult> {
  const validated = userSettingsSchema.parse(settings);
  const storageKey = getUserSettingsStorageKey(userId);
  await browser.storage.local.set({ [storageKey]: validated, [USER_SETTINGS_STORAGE_KEY]: validated });
  if (!token || !userId) return { settings: validated, synced: false };

  try {
    const result = await updateRemoteSettings(token, validated);
    await browser.storage.local.set({
      [storageKey]: result,
      [USER_SETTINGS_STORAGE_KEY]: result,
      [getPendingSyncKey(userId)]: null,
    });
    return { settings: result, synced: true };
  } catch {
    await browser.storage.local.set({ [getPendingSyncKey(userId)]: validated });
    return { settings: validated, synced: false };
  }
}

async function updateRemoteSettings(token: string, settings: UserSettingsInput) {
  const result = await request<{ settings: UserSettingsInput }>("/api/settings", token, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(settings),
  });
  const parsed = userSettingsSchema.safeParse(result.settings);
  if (!parsed.success) throw new Error("The API returned invalid settings.");
  return parsed.data;
}

function getPendingSyncKey(userId: string | null) {
  return `readtrack.user-settings-pending:${userId ?? "device"}`;
}

function getUserSettingsStorageKey(userId: string | null) {
  return `readtrack.user-settings:${userId ?? "device"}`;
}

async function request<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${token}`);
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
    });
  } catch {
    throw new Error("Could not reach the ReadTrack API.");
  }
  if (!response.ok) throw new Error(`Settings request failed (${response.status}).`);
  return (await response.json()) as T;
}
