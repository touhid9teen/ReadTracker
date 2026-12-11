import { browser } from "wxt/browser";

const API_BASE_URL = "http://localhost:3001";
export const AUTH_TOKEN_STORAGE_KEY = "readtrack.auth-token";

export interface AuthUser {
  id: string;
  name: string | null;
  email: string;
}

interface TokenResponse {
  token: string;
  expiresAt: string;
  user: AuthUser;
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

  const body = (await response.json().catch(() => null)) as { error?: string } | null;
  if (!response.ok) {
    if (body?.error === "email_already_registered") {
      throw new Error("An account with this email already exists.");
    }
    if (body?.error === "invalid_email_or_password") {
      throw new Error("Email or password is incorrect.");
    }
    if (body?.error === "invalid_input") {
      throw new Error("Check your name, email, and password, then try again.");
    }
    if (body?.error === "too_many_requests") {
      throw new Error("Too many attempts. Please wait before trying again.");
    }
    if (response.status === 401) {
      throw new Error("Your sign-in expired. Please sign in again.");
    }
    throw new Error("Authentication could not be completed. Please try again.");
  }

  return body as T;
}

async function saveToken(credentials: { email: string; password: string }) {
  const result = await request<TokenResponse>("/api/auth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });
  await browser.storage.local.set({ [AUTH_TOKEN_STORAGE_KEY]: result.token });
  return result.user;
}

export function signInWithPassword(email: string, password: string) {
  return saveToken({ email, password });
}

export async function registerWithPassword(name: string, email: string, password: string) {
  await request<{ user: AuthUser }>("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });
  return saveToken({ email, password });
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
