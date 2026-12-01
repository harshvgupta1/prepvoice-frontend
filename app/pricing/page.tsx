"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Sparkles, Zap, ArrowRight, Mic, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { UpgradeModal } from "@/components/UpgradeModal";

export default function PricingPage() {
  const { user } = useAuth();
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [modalOpen, setModalOpen] = useState(false);

  const isPro = user?.plan === "pro";

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3.5 py-1 text-xs font-semibold text-sky-300 mb-4">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Simple Pricing • Built for Job Seekers</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight">
          Human Coaching Costs $200/hr.{" "}
          <span className="bg-gradient-to-r from-sky-400 to-purple-400 bg-clip-text text-transparent">
            Practice Unlimited for $19.
          </span>
        </h1>
        <p className="mt-4 text-sm sm:text-base text-zinc-400">
          Start free with express voice drills, or unlock full 30-minute company-calibrated loops and executive STAR rewrites.
        </p>

        {/* Billing Switcher */}
        <div className="mt-8 inline-flex rounded-2xl border border-white/10 bg-white/[0.04] p-1">
          <button
            type="button"
            onClick={() => setCycle("monthly")}
            className={`rounded-xl px-5 py-2 text-xs font-bold transition-all cursor-pointer ${
              cycle === "monthly" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-white"
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setCycle("yearly")}
            className={`rounded-xl px-5 py-2 text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              cycle === "yearly" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-white"
            }`}
          >
            <span>Annual</span>
            <span className="rounded-full bg-emerald-500/20 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-black text-emerald-300">
              Save 37%
            </span>
          </button>
        </div>
      </div>

      {/* Plan Cards */}
      <div className="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {/* Free Tier */}
        <div className="glass-panel rounded-3xl p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-white">Starter Free</h3>
              <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs font-semibold text-zinc-300">
                Free Forever
              </span>
            </div>
            <p className="mt-2 text-xs text-zinc-400">
              Test your speaking pace, filler words, and conversational comfort risk-free.
            </p>
            <div className="mt-6 flex items-baseline">
              <span className="text-4xl font-black text-white">$0</span>
              <span className="ml-1.5 text-xs text-zinc-500">/ forever</span>
            </div>

            <ul className="mt-8 space-y-3.5 text-xs text-zinc-300">
              <li className="flex items-center gap-3">
                <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                <span><strong className="text-white">3 Free Uses / Month</strong> (Sign in required)</span>
              </li>
              <li className="flex items-center gap-3">
                <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Resets automatically every month</span>
              </li>
              <li className="flex items-center gap-3">
                <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Live Acoustic Orb & WPM / Filler Counter</span>
              </li>
              <li className="flex items-center gap-3">
                <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Overall Readiness Score & STAR Summary</span>
              </li>
              <li className="flex items-center gap-3 text-zinc-600 line-through">
                <span className="h-4 w-4 flex items-center justify-center font-bold">✕</span>
                <span>30-Min Full Loop + Pressure Drill-Downs</span>
              </li>
              <li className="flex items-center gap-3 text-zinc-600 line-through">
                <span className="h-4 w-4 flex items-center justify-center font-bold">✕</span>
                <span>Top-1% Rewrite & Custom Job Description Injection</span>
              </li>
            </ul>
          </div>

          <div className="mt-8">
            <Link
              href={user ? "/setup" : "/login?redirect=/setup"}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] py-3 text-xs font-bold text-white hover:bg-white/[0.1] transition-all"
            >
              <Mic className="h-4 w-4" />
              <span>{user ? "Start Free Monthly Call" : "Sign In for 3 Free Uses / Month"}</span>
            </Link>
          </div>
        </div>

        {/* Pro Tier */}
        <div className="relative rounded-3xl border-2 border-sky-500/60 bg-gradient-to-b from-[#101627] to-[#0a0c15] p-8 shadow-2xl shadow-sky-500/10 flex flex-col justify-between overflow-hidden">
          <div className="absolute top-0 right-0 bg-gradient-to-r from-sky-500 to-indigo-600 px-4 py-1.5 text-[10px] font-black uppercase tracking-wider text-white rounded-bl-2xl">
            Most Popular
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-bold text-white">PrepVoice Pro</h3>
              <Sparkles className="h-4 w-4 text-sky-400" />
            </div>
            <p className="mt-2 text-xs text-zinc-400">
              Complete interview mastery for engineers, product managers, and active candidates.
            </p>

            <div className="mt-6 flex items-baseline">
              <span className="text-4xl font-black text-sky-400">
                {cycle === "monthly" ? "$19" : "$12"}
              </span>
              <span className="ml-1.5 text-xs text-zinc-400">
                {cycle === "monthly" ? "/ month" : "/ month (billed $144/yr)"}
              </span>
            </div>

            <ul className="mt-8 space-y-3.5 text-xs text-zinc-200">
              <li className="flex items-center gap-3 font-semibold">
                <Check className="h-4 w-4 text-sky-400 shrink-0" />
                <span>Unlimited 30-Minute Full-Loop Voice Interviews</span>
              </li>
              <li className="flex items-center gap-3">
                <Check className="h-4 w-4 text-sky-400 shrink-0" />
                <span>High-Pressure Senior Drill-Down Follow-Ups</span>
              </li>
              <li className="flex items-center gap-3">
                <Check className="h-4 w-4 text-sky-400 shrink-0" />
                <span>Big Tech / FAANG & Startup Company Calibration</span>
              </li>
              <li className="flex items-center gap-3">
                <Check className="h-4 w-4 text-sky-400 shrink-0" />
                <span>Turn-by-Turn Top-1% STAR Rewrites & PDF Export</span>
              </li>
              <li className="flex items-center gap-3">
                <Check className="h-4 w-4 text-sky-400 shrink-0" />
                <span>Custom Job Description Stack Question Injection</span>
              </li>
            </ul>
          </div>

          <div className="mt-8">
            {isPro ? (
              <div className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 py-3 text-xs font-bold text-emerald-300">
                <Check className="h-4 w-4" />
                <span>You Are on PrepVoice Pro</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 py-3.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 hover:brightness-110 transition-all cursor-pointer"
              >
                <Zap className="h-4 w-4 fill-white" />
                <span>Upgrade to PrepVoice Pro</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* FAQ */}
      <div className="mt-20 max-w-3xl mx-auto space-y-4">
        <h2 className="text-xl font-bold text-center text-white mb-6">Frequently Asked Questions</h2>
        <div className="glass-panel rounded-2xl p-5">
          <h3 className="text-sm font-bold text-white">Do I need special hardware or a quiet studio?</h3>
          <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">
            Any laptop or smartphone microphone works immediately in Chrome, Edge, or Safari. If you are in a quiet office and cannot speak aloud, PrepVoice also supports hybrid typing and simulated voice streams.
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Is my spoken audio stored publicly?</span>
          </h3>
          <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">
            No. Voice processing stays isolated to your active session, and transcripts/scorecards belong strictly to your private account.
          </p>
        </div>
      </div>

      <UpgradeModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultCycle={cycle}
      />
    </div>
  );
}
