"use client";

import { useState } from "react";
import Link from "next/link";
import { Lock, ArrowRight, Zap, Loader2, Sparkles } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { UpgradeModal } from "@/components/UpgradeModal";

interface FeatureGateProps {
  children: React.ReactNode;
  featureName: string;
  redirectPath: string;
  requireQuota?: boolean;
}

export function FeatureGate({
  children,
  featureName,
  redirectPath,
  requireQuota = false,
}: FeatureGateProps) {
  const { user, loading } = useAuth();
  const [showUpgrade, setShowUpgrade] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3 text-zinc-400">
        <Loader2 className="h-7 w-7 animate-spin text-sky-400" />
        <span className="text-xs font-semibold uppercase tracking-widest">
          Verifying Session...
        </span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <div className="glass-panel rounded-3xl p-8 sm:p-10 text-center space-y-5 relative overflow-hidden">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-500/30 bg-sky-500/10 text-sky-400 shadow-lg shadow-sky-500/10">
            <Lock className="h-7 w-7" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-black text-white tracking-tight">
              Sign In to Access {featureName}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-md mx-auto">
              Authentication is required before using AI coaching tools. Sign in to claim{" "}
              <strong className="text-sky-300">3 free uses per month</strong>, tracked securely on your account.
            </p>
          </div>

          <div className="pt-2 space-y-3">
            <Link
              href={`/login?redirect=${encodeURIComponent(redirectPath)}`}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 py-3.5 text-sm font-bold text-white shadow-xl shadow-indigo-600/30 hover:brightness-110 transition-all"
            >
              <span>Sign In to Claim 3 Free Uses / Month</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/pricing"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-sky-300 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5 text-sky-400" />
              <span>View Pro Subscription Plans →</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isPro = user.plan === "pro";
  const limit = user.freeSessionsLimit ?? 3;
  const used = user.freeSessionsUsed ?? 0;
  const remaining =
    user.freeMonthlyRemaining !== undefined
      ? user.freeMonthlyRemaining
      : Math.max(0, limit - used);

  if (requireQuota && !isPro && remaining <= 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <div className="glass-panel rounded-3xl p-8 sm:p-10 text-center space-y-5 relative overflow-hidden">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-400 shadow-lg shadow-amber-500/10">
            <Zap className="h-7 w-7 fill-amber-400" />
          </div>

          <div className="space-y-2">
            <span className="inline-block rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
              3 / 3 Monthly Free Uses Reached
            </span>
            <h2 className="text-2xl font-black text-white tracking-tight">
              Subscription Required to Continue
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-md mx-auto">
              You have used all <strong className="text-white">3 free uses</strong> available for your account this month. Subscribe to{" "}
              <strong className="text-sky-300">PrepVoice Pro</strong> to unlock unlimited mock interviews and priority AI scoring.
            </p>
          </div>

          <div className="pt-2 space-y-3">
            <button
              type="button"
              onClick={() => setShowUpgrade(true)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 via-indigo-600 to-purple-600 py-3.5 text-sm font-bold text-white shadow-xl shadow-indigo-600/30 hover:brightness-110 transition-all cursor-pointer"
            >
              <Zap className="h-4 w-4 fill-white" />
              <span>Upgrade to Pro Now</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <Link
              href="/dashboard"
              className="inline-block text-xs font-semibold text-zinc-400 hover:text-white transition-colors"
            >
              View Saved Scorecards in Dashboard →
            </Link>
          </div>
        </div>

        <UpgradeModal isOpen={showUpgrade} onClose={() => setShowUpgrade(false)} />
      </div>
    );
  }

  return <>{children}</>;
}
