"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AudioWaveform,
  LayoutDashboard,
  SlidersHorizontal,
  Mic,
  FileBarChart2,
  Sparkles,
  LogOut,
  Zap,
  Crown,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/setup", label: "Setup", icon: SlidersHorizontal },
  { href: "/interview", label: "Voice Room", icon: Mic },
  { href: "/report", label: "Scorecards", icon: FileBarChart2 },
  { href: "/pricing", label: "Pricing", icon: Sparkles },
];

function NavLinks() {
  const pathname = usePathname();

  return (
    <nav className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1 backdrop-blur-md">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
              active
                ? "bg-gradient-to-r from-sky-500/20 to-indigo-500/20 text-white border border-sky-400/30 shadow-sm shadow-sky-500/10"
                : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100 border border-transparent"
            }`}
          >
            <Icon className={`h-3.5 w-3.5 ${active ? "text-sky-400" : ""}`} />
            <span className="hidden md:inline">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function Navbar() {
  const { user, logout } = useAuth();
  const [confirmLogout, setConfirmLogout] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#07080d]/80 backdrop-blur-xl shadow-lg shadow-black/40 no-print">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 gap-3">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-3 group shrink-0">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-sky-500 via-indigo-600 to-purple-600 text-white shadow-lg shadow-sky-500/25 group-hover:scale-105 transition-transform">
              <AudioWaveform className="h-5 w-5" />
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#07080d]" />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-black tracking-tight text-white leading-none">
                Prep<span className="text-sky-400">Voice</span>
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 mt-0.5">
                AI Speech Coach
              </span>
            </div>
          </Link>

          {/* Center Nav */}
          <Suspense
            fallback={
              <div className="h-9 w-64 rounded-full border border-white/10 bg-white/[0.03]" />
            }
          >
            <NavLinks />
          </Suspense>

          {/* Right Auth / CTA */}
          <div className="flex items-center gap-2.5 shrink-0">
            {user?.plan === "pro" ? (
              <Link
                href="/pricing"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/20 transition-colors"
              >
                <Crown className="h-3.5 w-3.5 text-amber-400" />
                <span>PRO</span>
              </Link>
            ) : (
              <Link
                href="/pricing"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-bold text-sky-300 hover:bg-sky-500/20 transition-colors"
              >
                <Zap className="h-3.5 w-3.5 text-sky-400" />
                <span>Upgrade</span>
              </Link>
            )}

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] pl-1.5 pr-3 py-1 hover:border-white/20 transition-colors"
                >
                  {user.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className="h-6 w-6 rounded-full object-cover ring-1 ring-white/20"
                    />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 text-[11px] font-bold text-white">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden lg:inline text-xs font-semibold text-zinc-200 max-w-[100px] truncate">
                    {user.name.split(" ")[0]}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setConfirmLogout(true)}
                  title="Sign out"
                  className="rounded-xl p-2 text-zinc-400 hover:bg-white/[0.06] hover:text-rose-400 transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/setup"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:brightness-110 transition-all"
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Start Mock Call</span>
                  <span className="sm:hidden">Start</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Sign Out Confirmation Modal */}
      {confirmLogout && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setConfirmLogout(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#0d1019] p-6 shadow-2xl text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400">
              <LogOut className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-white">Sign Out of PrepVoice?</h3>
            <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">
              Your local practice scorecards remain saved in this browser, and you can sign back in anytime.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmLogout(false)}
                className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] py-2.5 text-xs font-semibold text-zinc-300 hover:bg-white/[0.08] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  setConfirmLogout(false);
                }}
                className="flex-1 rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
