import { useCallback, useEffect, useState } from "react";
import {
  clearAuthToken,
  getCurrentUser,
  readAuthToken,
  signInWithOAuth,
  type AuthProvider,
  type AuthUser,
} from "../services/auth-client";
import { loadUserSettings } from "../services/user-settings";

export interface AuthStore {
  user: AuthUser | null;
  ready: boolean;
  signIn: (provider?: AuthProvider) => Promise<void>;
  signOut: () => Promise<void>;
}

export function useAuthStore(): AuthStore {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const token = await readAuthToken();
        if (token) {
          try {
            const currentUser = await getCurrentUser(token);
            await loadUserSettings(token, currentUser.id);
            if (mounted) setUser(currentUser);
          } catch {
            await clearAuthToken();
          }
        }
      } finally {
        if (mounted) setReady(true);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const signIn = useCallback(async (provider?: AuthProvider) => {
    const signedInUser = await signInWithOAuth(provider);
    const token = await readAuthToken();
    await loadUserSettings(token, signedInUser.id).catch(() => undefined);
    setUser(signedInUser);
  }, []);

  const signOut = useCallback(async () => {
    await clearAuthToken();
    await loadUserSettings(null, null).catch(() => undefined);
    setUser(null);
  }, []);

  return { user, ready, signIn, signOut };
}
