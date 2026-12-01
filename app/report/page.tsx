"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Sparkles,
  Download,
  RotateCcw,
  Gauge,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Check,
  Award,
  Mic,
  ArrowRight,
  MessageSquareQuote,
} from "lucide-react";
import { RadialScoreGauge } from "@/components/RadialScoreGauge";
import { TranscriptHighlight } from "@/components/TranscriptHighlight";
import { getSessionById, getStoredSessions } from "@/lib/storage";
import { apiRequest } from "@/lib/api";
import {
  companyStyleLabel,
  DEMO_SESSIONS,
  formatDurationClock,
  roundTypeLabel,
} from "@/lib/starAnalyzer";
import { InterviewSession } from "@/types";
import { FeatureGate } from "@/components/FeatureGate";

function ReportContent() {
  const searchParams = useSearchParams();
  const idParam = searchParams.get("id");

  const [session, setSession] = useState<InterviewSession | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      if (idParam) {
        try {
          const remote = await apiRequest<{ session: InterviewSession }>(`/interviews/${idParam}`);
          if (active && remote.session) {
            setSession(remote.session);
            return;
          }
        } catch {}

        const found = getSessionById(idParam);
        if (active && found) {
          setSession(found);
          return;
        }
      }
      try {
        const listRes = await apiRequest<{ sessions: InterviewSession[] }>("/interviews");
        if (active && Array.isArray(listRes.sessions) && listRes.sessions.length > 0) {
          setSession(listRes.sessions[0]);
          return;
        }
      } catch {}

      const all = getStoredSessions();
      if (active) setSession(all[0] || DEMO_SESSIONS[0]);
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [idParam]);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (!session) {
    return (
      <div className="p-16 text-center text-sm text-zinc-400">
        Loading Interview Scorecard...
      </div>
    );
  }

  const pacePercent = Math.min(100, Math.max(0, Math.round(((session.avgWpm - 80) / 140) * 100)));
  const isPaceOptimal = session.avgWpm >= 125 && session.avgWpm <= 160;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* HEADER BAR */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3.5 py-1 text-xs font-semibold text-sky-300 mb-2.5">
            <Award className="h-3.5 w-3.5" />
            <span>Post-Interview Acoustic & STAR Report</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            {session.config.roleTitle}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-zinc-400">
            {companyStyleLabel(session.config.companyStyle)} • {roundTypeLabel(session.config.roundType)} • Duration{" "}
            {formatDurationClock(session.totalDurationSeconds)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-bold text-zinc-200 hover:bg-white/[0.08] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Save PDF Report</span>
          </button>

          <Link
            href="/setup"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:brightness-110"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Practice Another Loop</span>
          </Link>
        </div>
      </div>

      {/* HERO READINESS & STAR BREAKDOWN */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Score & Verdict */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-6 flex flex-col items-center justify-center text-center space-y-4">
          <RadialScoreGauge score={session.overallScore} label="Overall Readiness" size={160} />

          <div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-black uppercase tracking-wider border ${
                session.verdict === "Strong Hire" || session.verdict === "Hire"
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : session.verdict === "Lean Hire"
                  ? "border-sky-500/40 bg-sky-500/15 text-sky-300"
                  : "border-amber-500/40 bg-amber-500/15 text-amber-300"
              }`}
            >
              Verdict: {session.verdict}
            </span>
          </div>

          {/* 4 STAR Bars */}
          <div className="w-full pt-4 border-t border-white/10 space-y-2.5 text-left">
            {[
              { label: "S — Situation Clarity", value: session.starAverage.situation },
              { label: "T — Task Ownership", value: session.starAverage.task },
              { label: "A — Execution Depth", value: session.starAverage.action },
              { label: "R — Quantified Result", value: session.starAverage.result },
            ].map((bar) => (
              <div key={bar.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-zinc-300">{bar.label}</span>
                  <span className="font-black text-sky-400">{bar.value}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500"
                    style={{ width: `${bar.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Acoustic Delivery Telemetry & Coaching Priorities */}
        <div className="lg:col-span-7 space-y-5">
          {/* Acoustic Metrics Trio */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-panel rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="font-semibold">Speaking Pace</span>
                <Gauge className="h-4 w-4 text-sky-400" />
              </div>
              <div className="text-2xl font-black text-white">{session.avgWpm} WPM</div>
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full ${isPaceOptimal ? "bg-emerald-400" : "bg-amber-400"}`}
                  style={{ width: `${pacePercent}%` }}
                />
              </div>
              <div className="text-[10px] text-zinc-500">Sweet spot: 130–155 WPM</div>
            </div>

            <div className="glass-panel rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="font-semibold">Response Latency</span>
                <Clock className="h-4 w-4 text-indigo-400" />
              </div>
              <div className="text-2xl font-black text-white">{session.avgLatencySeconds}s</div>
              <div className="text-[11px] text-emerald-400 font-semibold">
                {session.avgLatencySeconds <= 2.5 ? "Confident quick start" : "Consider quicker framing"}
              </div>
              <div className="text-[10px] text-zinc-500">Time before first spoken word</div>
            </div>

            <div className="glass-panel rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="font-semibold">Verbal Fillers</span>
                <AlertTriangle className="h-4 w-4 text-amber-400" />
              </div>
              <div className="text-2xl font-black text-amber-400">{session.totalFillers} Hits</div>
              <div className="flex flex-wrap gap-1">
                {session.fillerSummary.length > 0 ? (
                  session.fillerSummary.slice(0, 3).map((f) => (
                    <span
                      key={f.word}
                      className="rounded-md bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-bold text-amber-300"
                    >
                      &ldquo;{f.word}&rdquo; ×{f.count}
                    </span>
                  ))
                ) : (
                  <span className="text-[11px] text-emerald-400 font-semibold">Zero fillers!</span>
                )}
              </div>
            </div>
          </div>

          {/* Strengths & Priority Action Plan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="glass-panel rounded-2xl p-5 border-emerald-500/20">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400 mb-3">
                <CheckCircle2 className="h-4 w-4" />
                <span>What Worked Well</span>
              </h3>
              <ul className="space-y-2.5 text-xs text-zinc-300 leading-relaxed">
                {session.topStrengths.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="glass-panel rounded-2xl p-5 border-amber-500/20">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400 mb-3">
                <Sparkles className="h-4 w-4" />
                <span>High-Leverage Fixes</span>
              </h3>
              <ul className="space-y-2.5 text-xs text-zinc-300 leading-relaxed">
                {session.priorityFixes.map((fix, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0" />
                    <span>{fix}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* QUESTION-BY-QUESTION TRANSCRIPT & REWRITE BREAKDOWN */}
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-white">Turn-by-Turn Transcript & Gold Rewrites</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Compare your verbatim spoken response (with verbal tics highlighted) against the polished executive framing.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="text-xs font-bold text-sky-400 hover:text-sky-300 flex items-center gap-1 no-print"
          >
            <span>All Sessions</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {session.turns.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm text-zinc-300">
              Summary scorecard loaded from session archive. Run a new interactive voice loop to record verbatim turn transcripts.
            </p>
            <Link
              href="/setup"
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white"
            >
              <Mic className="h-3.5 w-3.5" />
              <span>Start Voice Session</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {session.turns.map((turn, idx) => (
              <div key={turn.id} className="glass-panel rounded-3xl p-6 space-y-5">
                {/* Turn Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-white/10">
                  <div className="space-y-1 max-w-2xl">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${
                        turn.isFollowUp
                          ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                          : "border-sky-500/30 bg-sky-500/10 text-sky-300"
                      }`}
                    >
                      {turn.isFollowUp ? "Drill-Down Follow-Up" : `Turn ${idx + 1} • Core Question`}
                    </span>
                    <h3 className="text-base font-bold text-white leading-snug">
                      &ldquo;{turn.question}&rdquo;
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded-xl border border-white/10 bg-black/40 px-3 py-1.5 text-xs font-bold text-zinc-200">
                      {turn.evaluation.wpm} WPM
                    </span>
                    <span className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-black text-emerald-300">
                      {turn.evaluation.overallScore}%
                    </span>
                  </div>
                </div>

                {/* Comparison Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* What You Said */}
                  <div className="rounded-2xl border border-white/10 bg-black/35 p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                        <MessageSquareQuote className="h-3.5 w-3.5 text-zinc-500" />
                        <span>Your Spoken Response</span>
                      </span>
                      <span className="text-[11px] font-semibold text-amber-300">
                        {turn.evaluation.totalFillers} filler{turn.evaluation.totalFillers === 1 ? "" : "s"}
                      </span>
                    </div>
                    <TranscriptHighlight text={turn.userAnswer} className="text-xs text-zinc-300" />
                  </div>

                  {/* Gold Standard Rewrite */}
                  <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.04] p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Top-1% Gold Standard Rewrite</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(turn.evaluation.goldStandardRewrite, turn.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-white/[0.1] cursor-pointer no-print"
                      >
                        {copiedId === turn.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-zinc-200 leading-relaxed">
                      {turn.evaluation.goldStandardRewrite}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ReportPage() {
  return (
    <FeatureGate featureName="Interview Scorecards" redirectPath="/report">
      <Suspense fallback={<div className="p-16 text-center text-sm text-zinc-400">Loading Scorecard...</div>}>
        <ReportContent />
      </Suspense>
    </FeatureGate>
  );
}
