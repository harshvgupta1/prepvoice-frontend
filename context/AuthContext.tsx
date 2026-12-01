"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { User } from "@/types";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  loginWithEmail: (email: string, name?: string) => Promise<boolean>;
  loginWithDemoAccount: () => Promise<boolean>;
  logout: () => void;
  upgradeToPro: () => void;
  incrementSessionUsage: () => void;
}

const AUTH_STORAGE_KEY = "prepvoice_user";
const LOGIN_TIME_KEY = "prepvoice_login_at";
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24-hour absolute session expiry

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const savedUser = localStorage.getItem(AUTH_STORAGE_KEY);
        const loginAt = Number(localStorage.getItem(LOGIN_TIME_KEY) || "0");
        if (savedUser) {
          if (loginAt > 0 && Date.now() - loginAt > SESSION_TTL_MS) {
            localStorage.removeItem(AUTH_STORAGE_KEY);
            localStorage.removeItem(LOGIN_TIME_KEY);
          } else {
            setUser(JSON.parse(savedUser));
          }
        }
      } catch {}
      setLoading(false);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const persistUser = (nextUser: User | null) => {
    setUser(nextUser);
    try {
      if (nextUser) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
        if (!localStorage.getItem(LOGIN_TIME_KEY)) {
          localStorage.setItem(LOGIN_TIME_KEY, String(Date.now()));
        }
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        localStorage.removeItem(LOGIN_TIME_KEY);
      }
    } catch {}
  };

  const loginWithEmail = async (email: string, name?: string): Promise<boolean> => {
    const cleanName =
      name?.trim() ||
      email
        .split("@")[0]
        .replace(/[._-]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

    const nextUser: User = {
      id: `usr-${Date.now()}`,
      name: cleanName,
      email: email.trim().toLowerCase(),
      plan: "free",
      freeSessionsUsed: 0,
      freeSessionsLimit: 2,
    };
    localStorage.setItem(LOGIN_TIME_KEY, String(Date.now()));
    persistUser(nextUser);
    return true;
  };

  const loginWithDemoAccount = async (): Promise<boolean> => {
    const nextUser: User = {
      id: "usr-demo-pro",
      name: "Alex Morgan",
      email: "alex@prepvoice.ai",
      plan: "pro",
      freeSessionsUsed: 0,
      freeSessionsLimit: 999,
      proExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    };
    localStorage.setItem(LOGIN_TIME_KEY, String(Date.now()));
    persistUser(nextUser);
    return true;
  };

  const logout = () => {
    persistUser(null);
  };

  const upgradeToPro = () => {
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
        loginWithDemoAccount,
        logout,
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
