"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Mic,
  TrendingUp,
  Gauge,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  Trash2,
  Search,
  Sparkles,
  BookOpen,
  Play,
  Crown,
} from "lucide-react";
import { deleteStoredSession, getStoredSessions } from "@/lib/storage";
import { apiRequest } from "@/lib/api";
import {
  companyStyleLabel,
  formatDurationClock,
  QUESTION_BANK,
  roundTypeLabel,
} from "@/lib/starAnalyzer";
import { useAuth } from "@/context/AuthContext";
import { InterviewSession, RoundType } from "@/types";
import { FeatureGate } from "@/components/FeatureGate";

function DashboardContent() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [roundFilter, setRoundFilter] = useState<"all" | RoundType>("all");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      const local = getStoredSessions();
      if (active) {
        setSessions(local);
        setMounted(true);
      }
      try {
        const remote = await apiRequest<{ sessions: InterviewSession[] }>("/interviews");
        if (active && Array.isArray(remote.sessions) && remote.sessions.length > 0) {
          setSessions(remote.sessions);
        }
      } catch {
        // Offline fallback cleanly keeps localStorage sessions
      }
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const updated = deleteStoredSession(id);
    setSessions(updated);
    try {
      await apiRequest(`/interviews/${id}`, { method: "DELETE" });
    } catch {}
  };

  const avgScore =
    sessions.length > 0
      ? Math.round(sessions.reduce((sum, s) => sum + s.overallScore, 0) / sessions.length)
      : 0;
  const avgWpm =
    sessions.length > 0
      ? Math.round(sessions.reduce((sum, s) => sum + s.avgWpm, 0) / sessions.length)
      : 0;
  const avgFillers =
    sessions.length > 0
      ? Number(
          (sessions.reduce((sum, s) => sum + s.totalFillers, 0) / sessions.length).toFixed(1)
        )
      : 0;
  const totalMinutes = Math.round(
    sessions.reduce((sum, s) => sum + s.totalDurationSeconds, 0) / 60
  );

  const filteredSessions = sessions.filter((s) => {
    const matchesRound = roundFilter === "all" || s.config.roundType === roundFilter;
    const matchesSearch =
      !searchQuery.trim() ||
      s.config.roleTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      roundTypeLabel(s.config.roundType).toLowerCase().includes(searchQuery.toLowerCase());
    return matchesRound && matchesSearch;
  });

  // Simple SVG Sparkline points for Score Progression
  const trendSessions = [...sessions].reverse().slice(-7);
  const svgPoints =
    trendSessions.length >= 2
      ? trendSessions
          .map((s, idx) => {
            const x = (idx / (trendSessions.length - 1)) * 280 + 10;
            const y = 78 - ((Math.max(40, Math.min(100, s.overallScore)) - 40) / 60) * 62;
            return `${x},${y}`;
          })
          .join(" ")
      : "10,60 150,42 290,26";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3.5 py-1 text-xs font-semibold text-sky-300 mb-2.5">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Acoustic Performance & Session Vault</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Interview Readiness Dashboard
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Track vocal pacing improvements, filler reduction trends, and jump back into targeted drills.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {user?.plan === "pro" && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-bold text-amber-300">
              <Crown className="h-3.5 w-3.5" />
              <span>PRO Active</span>
            </span>
          )}
          <Link
            href="/setup"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-lg shadow-indigo-600/25 hover:brightness-110 transition-all"
          >
            <Mic className="h-4 w-4" />
            <span>New Mock Interview</span>
          </Link>
        </div>
      </div>

      {/* KPI GRID + TREND */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="font-semibold uppercase tracking-wider">Avg Score</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-3 text-3xl font-black text-white">
            {mounted ? `${avgScore}%` : "--"}
          </div>
          <div className="mt-1 text-[11px] text-emerald-400 font-medium">
            {sessions.length} recorded loops
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="font-semibold uppercase tracking-wider">Avg Pace</span>
            <Gauge className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-3 text-3xl font-black text-white">
            {mounted ? `${avgWpm}` : "--"}
            <span className="text-sm font-bold text-zinc-400 ml-1">WPM</span>
          </div>
          <div className="mt-1 text-[11px] text-zinc-500">Target: 135–155 WPM</div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="font-semibold uppercase tracking-wider">Avg Fillers</span>
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-3 text-3xl font-black text-amber-400">
            {mounted ? avgFillers : "--"}
          </div>
          <div className="mt-1 text-[11px] text-zinc-500">Per completed session</div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="font-semibold uppercase tracking-wider">Practice Time</span>
            <Clock className="h-4 w-4 text-purple-400" />
          </div>
          <div className="mt-3 text-3xl font-black text-white">
            {mounted ? `${totalMinutes}m` : "--"}
          </div>
          <div className="mt-1 text-[11px] text-zinc-500">Spoken rehearsal logged</div>
        </div>

        {/* Mini SVG Trend Chart */}
        <div className="glass-panel rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            <span>Readiness Trend</span>
            <span className="text-sky-400">Last {Math.max(1, trendSessions.length)}</span>
          </div>
          <svg viewBox="0 0 300 90" className="w-full h-16 overflow-visible mt-1">
            <polyline
              fill="none"
              stroke="url(#trendGrad)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={svgPoints}
            />
            <defs>
              <linearGradient id="trendGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#10b981" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* SAVED SESSIONS ARCHIVE */}
      <div className="glass-panel rounded-3xl overflow-hidden">
        <div className="border-b border-white/10 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-white">Completed Interview Sessions</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Click any session to review verbatim filler highlights and Top-1% STAR rewrites.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search role..."
                className="w-44 rounded-xl border border-white/10 bg-black/40 py-1.5 pl-8 pr-3 text-xs text-white placeholder-zinc-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <select
              value={roundFilter}
              onChange={(e) => setRoundFilter(e.target.value as "all" | RoundType)}
              className="rounded-xl border border-white/10 bg-black/50 px-3 py-1.5 text-xs text-zinc-200 focus:border-sky-500 focus:outline-none"
            >
              <option value="all">All Rounds</option>
              <option value="behavioral">Behavioral (STAR)</option>
              <option value="technical">Technical Deep Dive</option>
              <option value="system-design">System Design</option>
              <option value="executive">Product & Strategy</option>
            </select>
          </div>
        </div>

        {filteredSessions.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-semibold text-white">No matching sessions found</p>
            <Link
              href="/setup"
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white"
            >
              <Mic className="h-3.5 w-3.5" />
              <span>Record New Session</span>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {filteredSessions.map((s) => (
              <Link
                key={s.id}
                href={`/report?id=${s.id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-4 hover:bg-white/[0.03] transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-500/25 bg-sky-500/10 text-sky-400 font-black text-sm">
                    {s.overallScore}%
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">{s.config.roleTitle}</h3>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 mt-0.5">
                      <span>{roundTypeLabel(s.config.roundType)}</span>
                      <span>•</span>
                      <span>{companyStyleLabel(s.config.companyStyle)}</span>
                      <span>•</span>
                      <span>{formatDurationClock(s.totalDurationSeconds)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="rounded-lg border border-white/10 bg-black/40 px-2.5 py-1 font-semibold text-zinc-300">
                      {s.avgWpm} WPM
                    </span>
                    <span className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 font-semibold text-amber-300">
                      {s.totalFillers} fillers
                    </span>
                    <span className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 font-bold text-emerald-300">
                      {s.verdict}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-sky-400">
                      <span>Report</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(s.id, e)}
                      title="Delete session"
                      className="rounded-lg p-1.5 text-zinc-500 hover:bg-rose-500/10 hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* CURATED QUESTION BANK EXPLORER */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-sky-400" />
              <span>Curated High-Frequency Question Drills</span>
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Jump directly into practicing real prompts asked at top engineering & product teams.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {QUESTION_BANK.map((q) => (
            <div
              key={q.id}
              className="glass-panel glass-panel-hover rounded-2xl p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider">
                  <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-sky-300">
                    {q.roleTag}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 border ${
                      q.difficulty === "Hard"
                        ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
                        : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                    }`}
                  >
                    {q.difficulty} • {q.companyTag}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-bold text-white leading-snug">
                  &ldquo;{q.question}&rdquo;
                </p>
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  <strong className="text-zinc-300">Rubric Tip:</strong> {q.tip}
                </p>
              </div>

              <Link
                href={`/setup?round=${q.roundType}&role=${encodeURIComponent(
                  q.roleTag
                )}&question=${encodeURIComponent(q.question)}`}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] py-2 text-xs font-bold text-sky-300 hover:bg-sky-500/15 hover:border-sky-500/40 transition-all"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Practice This Prompt</span>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <FeatureGate featureName="Analytics Dashboard" redirectPath="/dashboard">
      <DashboardContent />
    </FeatureGate>
  );
}
