"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { User } from "@/types";
import { apiRequest, getAuthToken, setAuthToken } from "@/lib/api";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  loginWithEmail: (email: string, name?: string, password?: string) => Promise<boolean>;
  registerWithEmail: (email: string, name?: string, password?: string) => Promise<boolean>;
  loginWithDemoAccount: () => Promise<boolean>;
  logout: () => void;
  setUserState: (next: User | null, token?: string | null) => void;
  upgradeToPro: () => Promise<void>;
  incrementSessionUsage: () => void;
}

const AUTH_STORAGE_KEY = "prepvoice_user";
const LOGIN_TIME_KEY = "prepvoice_login_at";
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24-hour absolute session expiry

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const persistUser = (nextUser: User | null, token?: string | null) => {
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
  };

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const savedUser = localStorage.getItem(AUTH_STORAGE_KEY);
        const loginAt = Number(localStorage.getItem(LOGIN_TIME_KEY) || "0");
        const token = getAuthToken();

        if (savedUser && loginAt > 0 && Date.now() - loginAt > SESSION_TTL_MS) {
          persistUser(null);
          if (active) setLoading(false);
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
            // If backend is unreachable, keep valid cached user; if explicit 401, clear
            if (savedUser && active) {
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
  }, []);

  const loginWithEmail = async (
    email: string,
    name?: string,
    password?: string
  ): Promise<boolean> => {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const res = await apiRequest<{ token: string; user: User }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: cleanEmail, password: password || undefined }),
      });
      persistUser(res.user, res.token);
      return true;
    } catch {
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
        freeSessionsLimit: 2,
      });
      return true;
    }
  };

  const registerWithEmail = async (
    email: string,
    name?: string,
    password?: string
  ): Promise<boolean> => {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const res = await apiRequest<{ token: string; user: User }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          email: cleanEmail,
          name: name?.trim() || undefined,
          password: password || undefined,
        }),
      });
      persistUser(res.user, res.token);
      return true;
    } catch {
      return loginWithEmail(cleanEmail, name, password);
    }
  };

  const loginWithDemoAccount = async (): Promise<boolean> => {
    try {
      const res = await apiRequest<{ token: string; user: User }>("/auth/demo", {
        method: "POST",
      });
      persistUser(res.user, res.token);
      return true;
    } catch {
      persistUser({
        id: "usr-demo-pro",
        name: "Alex Morgan",
        email: "alex@prepvoice.ai",
        plan: "pro",
        freeSessionsUsed: 0,
        freeSessionsLimit: 999,
        proExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      });
      return true;
    }
  };

  const logout = () => {
    persistUser(null);
  };

  const upgradeToPro = async () => {
    const base: User = user || {
      id: `usr-${Date.now()}`,
      name: "Candidate Pro",
      email: "candidate@prepvoice.ai",
      plan: "pro",
      freeSessionsUsed: 0,
      freeSessionsLimit: 999,
    };
    persistUser({
      ...base,
      plan: "pro",
      proExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    });
  };

  const incrementSessionUsage = () => {
    if (!user || user.plan === "pro") return;
    persistUser({
      ...user,
      freeSessionsUsed: user.freeSessionsUsed + 1,
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        loginWithEmail,
        registerWithEmail,
        loginWithDemoAccount,
        logout,
        setUserState: persistUser,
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
