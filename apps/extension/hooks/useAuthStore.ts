import { useCallback, useEffect, useState } from "react";
import {
  clearAuthToken,
  getCurrentUser,
  readAuthToken,
  signInWithOAuth,
  type AuthUser,
} from "../services/auth-client";

export interface AuthStore {
  user: AuthUser | null;
  ready: boolean;
  signIn: () => Promise<void>;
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

  const signIn = useCallback(async () => {
    const signedInUser = await signInWithOAuth();
    setUser(signedInUser);
  }, []);

  const signOut = useCallback(async () => {
    await clearAuthToken();
    setUser(null);
  }, []);

  return { user, ready, signIn, signOut };
}
