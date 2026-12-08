"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { isApiError } from "@/lib/api/client";
import { authApi } from "@/lib/api/endpoints";
import { sessionStore } from "@/lib/auth/session-store";
import type { LoginPayload, RegisterPayload, User } from "@/types/api";

export type AuthStatus = "loading" | "authenticated" | "anonymous";

interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  token: string | null;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  updateProfile: (payload: { avatarUrl?: string | null }) => Promise<User>;
  /** Clears the local session without calling the API (e.g. after a 401). */
  clearSession: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(
    sessionStore.subscribe,
    sessionStore.getSnapshot,
    sessionStore.getServerSnapshot,
  );

  const token = snapshot.session?.token ?? null;
  const user = snapshot.session?.user ?? null;
  const status: AuthStatus = !snapshot.hydrated ? "loading" : token ? "authenticated" : "anonymous";

  // Re-validate the stored token against `GET /auth/me`. The backend rejects
  // tokens whose tokenVersion was bumped by a logout on another device.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    authApi
      .me(token)
      .then((fresh) => {
        if (!cancelled) sessionStore.updateUser(fresh);
      })
      .catch((error: unknown) => {
        if (!cancelled && isApiError(error) && error.kind === "unauthorized") {
          sessionStore.set(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const login = useCallback(async (payload: LoginPayload) => {
    const res = await authApi.login(payload);
    sessionStore.set({ token: res.accessToken, user: res.user });
    return res.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const res = await authApi.register(payload);
    sessionStore.set({ token: res.accessToken, user: res.user });
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    const current = sessionStore.getToken();
    try {
      if (current) await authApi.logout(current);
    } catch {
      /* token already invalid or API offline – still clear locally */
    } finally {
      sessionStore.set(null);
    }
  }, []);

  const updateProfile = useCallback(async (payload: { avatarUrl?: string | null }) => {
    const current = sessionStore.getToken();
    if (!current) throw new Error("Not authenticated");
    const updated = await authApi.updateProfile(current, payload);
    sessionStore.set({ token: current, user: updated });
    return updated;
  }, []);

  const clearSession = useCallback(() => sessionStore.set(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, token, login, register, logout, updateProfile, clearSession }),
    [status, user, token, login, register, logout, updateProfile, clearSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
