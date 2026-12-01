"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { User } from "@/types";
import { apiRequest, getAuthToken, setAuthToken } from "@/lib/api";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  loginWithGoogleCredential: (credential: string) => Promise<boolean>;
  loginWithEmail: (email: string, name?: string, password?: string) => Promise<{ ok: boolean; error?: string }>;
  registerWithEmail: (
    email: string,
    name?: string,
    password?: string,
    confirmPassword?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  setUserState: (next: User | null, token?: string | null) => void;
  refreshUser: () => Promise<void>;
  upgradeToPro: () => Promise<void>;
  incrementSessionUsage: () => void;
}

const AUTH_STORAGE_KEY = "prepvoice_user";
const LOGIN_TIME_KEY = "prepvoice_login_at";
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24-hour absolute session expiry

function isJwtExpired(token: string): boolean {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;
    const payload = JSON.parse(atob(parts[1]));
    return Boolean(payload.exp && Date.now() >= payload.exp * 1000);
  } catch {
    return false;
  }
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const persistUser = useCallback((nextUser: User | null, token?: string | null) => {
    setUser(nextUser);
    try {
      if (nextUser) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
        localStorage.setItem(LOGIN_TIME_KEY, String(Date.now()));
        if (token !== undefined) setAuthToken(token);
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        localStorage.removeItem(LOGIN_TIME_KEY);
        setAuthToken(null);
      }
    } catch {}
  }, []);

  const triggerExpiredLogout = useCallback(() => {
    persistUser(null);
    if (typeof window !== "undefined") {
      const p = window.location.pathname;
      if (!p.includes("/login") && !p.includes("/signup")) {
        router.push(`/login?expired=true&redirect=${encodeURIComponent(p)}`);
      }
    }
  }, [persistUser, router]);

  useEffect(() => {
    const onExpired = () => {
      triggerExpiredLogout();
    };
    window.addEventListener("session-expired", onExpired);
    return () => window.removeEventListener("session-expired", onExpired);
  }, [triggerExpiredLogout]);

  // Active 24-hour background session watchdog (logs user out automatically even if tab stays open)
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      try {
        const loginAt = Number(localStorage.getItem(LOGIN_TIME_KEY) || "0");
        const token = getAuthToken();
        const over24h = loginAt > 0 && Date.now() - loginAt >= SESSION_TTL_MS;
        const jwtExpired = token ? isJwtExpired(token) : false;
        if (over24h || jwtExpired) {
          triggerExpiredLogout();
        }
      } catch {}
    }, 15000);
    return () => clearInterval(interval);
  }, [user, triggerExpiredLogout]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const savedUser = localStorage.getItem(AUTH_STORAGE_KEY);
        const loginAt = Number(localStorage.getItem(LOGIN_TIME_KEY) || "0");
        const token = getAuthToken();

        const over24h = loginAt > 0 && Date.now() - loginAt >= SESSION_TTL_MS;
        const jwtExpired = token ? isJwtExpired(token) : false;

        if (savedUser && (over24h || jwtExpired)) {
          if (active) setLoading(false);
          triggerExpiredLogout();
          return;
        }

        if (token) {
          try {
            const res = await apiRequest<{ user: User }>("/auth/me");
            if (active && res.user) {
              setUser(res.user);
              localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(res.user));
            }
          } catch {
            if (savedUser && active && getAuthToken()) {
              setUser(JSON.parse(savedUser));
            }
          }
        } else if (savedUser && active) {
          setUser(JSON.parse(savedUser));
        }
      } catch {}
      if (active) setLoading(false);
    }, 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [triggerExpiredLogout]);

  const loginWithGoogleCredential = async (credential: string): Promise<boolean> => {
    try {
      const res = await apiRequest<{ token: string; user: User }>("/auth/google", {
        method: "POST",
        body: JSON.stringify({ credential }),
      });
      if (res?.token && res?.user) {
        persistUser(res.user, res.token);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const loginWithEmail = async (
    email: string,
    name?: string,
    password?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const res = await apiRequest<{ token: string; user: User }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: cleanEmail, password: password || undefined }),
      });
      persistUser(res.user, res.token);
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sign in failed.";
      // Only fall back to local cache if backend network request itself failed
      if (msg.includes("Failed to fetch") || msg.includes("aborted")) {
        const cleanName =
          name?.trim() ||
          cleanEmail
            .split("@")[0]
            .replace(/[._-]/g, " ")
            .replace(/\b\w/g, (c) => c.toUpperCase());

        persistUser({
          id: `usr-${Date.now()}`,
          name: cleanName,
          email: cleanEmail,
          plan: "free",
          freeSessionsUsed: 0,
          freeSessionsLimit: 3,
          freeMonthlyRemaining: 3,
        });
        return { ok: true };
      }
      return { ok: false, error: msg };
    }
  };

  const registerWithEmail = async (
    email: string,
    name?: string,
    password?: string,
    confirmPassword?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const res = await apiRequest<{ token: string; user: User }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          email: cleanEmail,
          name: name?.trim() || undefined,
          password: password || undefined,
          confirmPassword: confirmPassword || undefined,
        }),
      });
      persistUser(res.user, res.token);
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Registration failed.";
      if (msg.includes("Failed to fetch") || msg.includes("aborted")) {
        return loginWithEmail(cleanEmail, name, password);
      }
      return { ok: false, error: msg };
    }
  };

  const logout = () => {
    persistUser(null);
  };

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiRequest<{ user: User }>("/auth/me");
      if (res?.user) {
        setUser(res.user);
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(res.user));
      }
    } catch {}
  }, []);

  const upgradeToPro = async () => {
    const base: User = user || {
      id: `usr-${Date.now()}`,
      name: "Candidate Pro",
      email: "candidate@prepvoice.ai",
      plan: "pro",
      freeSessionsUsed: 0,
      freeSessionsLimit: 999,
      freeMonthlyRemaining: 999,
    };
    persistUser({
      ...base,
      plan: "pro",
      proExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    });
  };

  const incrementSessionUsage = () => {
    if (!user || user.plan === "pro") return;
    const nextUsed = (user.freeSessionsUsed || 0) + 1;
    const limit = user.freeSessionsLimit || 3;
    persistUser({
      ...user,
      freeSessionsUsed: nextUsed,
      freeMonthlyRemaining: Math.max(0, limit - nextUsed),
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        loginWithGoogleCredential,
        loginWithEmail,
        registerWithEmail,
        logout,
        setUserState: persistUser,
        refreshUser,
        upgradeToPro,
        incrementSessionUsage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
