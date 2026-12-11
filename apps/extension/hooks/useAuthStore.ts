import { useCallback, useEffect, useState } from "react";
import {
  clearAuthToken,
  getCurrentUser,
  readAuthToken,
  registerWithPassword,
  signInWithPassword,
  type AuthUser,
} from "../services/auth-client";

export interface AuthStore {
  user: AuthUser | null;
  ready: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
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

  const signIn = useCallback(async (email: string, password: string) => {
    const signedInUser = await signInWithPassword(email, password);
    setUser(signedInUser);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const registeredUser = await registerWithPassword(name, email, password);
    setUser(registeredUser);
  }, []);

  const signOut = useCallback(async () => {
    await clearAuthToken();
    setUser(null);
  }, []);

  return { user, ready, signIn, register, signOut };
}
