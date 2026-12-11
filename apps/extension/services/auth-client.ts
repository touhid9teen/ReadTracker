import { browser } from "wxt/browser";
import { API_BASE_URL } from "./api-base-url";

export const AUTH_TOKEN_STORAGE_KEY = "readtrack.auth-token";

export type AuthProvider = "google" | "github";

export interface AuthUser {
  id: string;
  name: string | null;
  email: string | null;
}

interface UserResponse {
  user: AuthUser;
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, init);
  } catch {
    throw new Error("Could not reach the ReadTrack API. Start the API server and try again.");
  }

  if (!response.ok) {
    if (response.status === 401) throw new Error("Your sign-in expired. Please sign in again.");
    throw new Error("Authentication could not be completed. Please try again.");
  }
  return (await response.json()) as T;
}

export async function signInWithOAuth(provider?: AuthProvider) {
  const redirectUri = browser.identity.getRedirectURL();
  const signInUrl = provider
    ? new URL("/api/auth/extension/signin", API_BASE_URL)
    : new URL("/api/auth/signin", API_BASE_URL);
  if (provider) {
    signInUrl.searchParams.set("provider", provider);
  } else {
    signInUrl.searchParams.set("callbackUrl", new URL("/api/auth/extension/complete", API_BASE_URL).toString());
  }

  let callbackUrl: string | undefined;
  try {
    callbackUrl = await browser.identity.launchWebAuthFlow({ url: signInUrl.toString(), interactive: true });
  } catch {
    throw new Error("Could not open the sign-in window. Check the OAuth provider configuration and try again.");
  }

  if (!callbackUrl || !callbackUrl.startsWith(redirectUri)) {
    throw new Error("Sign-in was cancelled or returned an invalid response.");
  }

  const callback = new URL(callbackUrl);
  const result = new URLSearchParams(callback.hash.slice(1));
  const token = result.get("token");
  if (!token) throw new Error("Sign-in did not return an account token. Please try again.");

  await browser.storage.local.set({ [AUTH_TOKEN_STORAGE_KEY]: token });
  return getCurrentUser(token);
}

export async function getCurrentUser(token: string) {
  const result = await request<UserResponse>("/api/auth/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
  return result.user;
}

export async function clearAuthToken() {
  await browser.storage.local.remove(AUTH_TOKEN_STORAGE_KEY);
}

export async function readAuthToken(): Promise<string | null> {
  const stored = await browser.storage.local.get(AUTH_TOKEN_STORAGE_KEY);
  const token = stored[AUTH_TOKEN_STORAGE_KEY];
  return typeof token === "string" ? token : null;
}
