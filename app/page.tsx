"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Mic,
  ArrowRight,
  Sparkles,
  AudioWaveform,
  Gauge,
  AlertTriangle,
  CheckCircle2,
  Zap,
  Copy,
  Check,
  Briefcase,
  Code2,
  Layers,
  Users,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { VoiceOrbCanvas, VoiceOrbMode } from "@/components/VoiceOrbCanvas";
import { RadialScoreGauge } from "@/components/RadialScoreGauge";
import { TranscriptHighlight } from "@/components/TranscriptHighlight";
import { SAMPLE_SPOKEN_ANSWERS } from "@/lib/starAnalyzer";

const ROLE_TRACKS = [
  {
    id: "technical",
    title: "Full Stack & Backend",
    subtitle: "API bottlenecks, SQL indexing, security & production incidents",
    icon: Code2,
    color: "text-sky-400 border-sky-500/30 bg-sky-500/10",
  },
  {
    id: "system-design",
    title: "System Design Loops",
    subtitle: "WebSockets, distributed rate limiting, queues & scaling trade-offs",
    icon: Layers,
    color: "text-indigo-400 border-indigo-500/30 bg-indigo-500/10",
  },
  {
    id: "behavioral",
    title: "Behavioral & STAR",
    subtitle: "Conflict resolution, ambiguity, tight deadlines & ownership",
    icon: Users,
    color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  },
  {
    id: "executive",
    title: "Product & Leadership",
    subtitle: "Roadmap prioritization, churn diagnostics & stakeholder alignment",
    icon: Briefcase,
    color: "text-purple-400 border-purple-500/30 bg-purple-500/10",
  },
];

export default function HomePage() {
  const [previewStage, setPreviewStage] = useState<"ai" | "user" | "audit">("user");
  const [copiedRewrite, setCopiedRewrite] = useState(false);

  const orbMode: VoiceOrbMode =
    previewStage === "ai"
      ? "ai-speaking"
      : previewStage === "user"
      ? "user-listening"
      : "analyzing";

  const handleCopyRewrite = () => {
    navigator.clipboard.writeText(SAMPLE_SPOKEN_ANSWERS.strong);
    setCopiedRewrite(true);
    setTimeout(() => setCopiedRewrite(false), 2000);
  };

  return (
    <div className="relative overflow-hidden">
      {/* HERO SECTION */}
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:px-8 lg:pt-16">
        <div className="text-center max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-4 py-1.5 text-xs font-semibold text-sky-300 backdrop-blur-md mb-6">
            <AudioWaveform className="h-3.5 w-3.5 text-sky-400 animate-pulse" />
            <span>Real-Time Conversational Voice AI Interview Studio</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white leading-[1.06]">
            Practice Tough Interviews{" "}
            <span className="bg-gradient-to-r from-sky-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
              Out Loud.
            </span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Speak naturally with an adaptive AI interviewer that asks dynamic drill-down follow-ups, tracks your speaking pace (WPM) and filler words in real time, and rewrites weak answers to top-1% STAR precision.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link
              href="/setup"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-indigo-600/30 hover:brightness-110 active:scale-[0.98] transition-all"
            >
              <Mic className="h-4 w-4" />
              <span>Start Free Mock Interview</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/report"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-zinc-200 hover:bg-white/[0.08] hover:border-white/25 transition-all backdrop-blur-md"
            >
              <span>Inspect Sample Scorecard</span>
            </Link>
          </div>
        </div>

        {/* INTERACTIVE LIVE STUDIO PREVIEW CARD */}
        <div className="mt-14 mx-auto max-w-6xl">
          <div className="glass-panel rounded-3xl border border-white/10 p-4 sm:p-6 lg:p-8 relative overflow-hidden">
            <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-indigo-600/15 blur-[90px] pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-sky-500/10 blur-[90px] pointer-events-none" />

            {/* Studio Top Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="flex gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                </div>
                <span className="text-xs font-mono text-zinc-400 ml-2">
                  prepvoice.studio/live — Senior Full Stack Engineer (Pressure Mode)
                </span>
              </div>

              {/* Interactive Stage Tabs */}
              <div className="inline-flex rounded-xl border border-white/10 bg-black/40 p-1">
                <button
                  type="button"
                  onClick={() => setPreviewStage("ai")}
                  className={`rounded-lg px-3 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                    previewStage === "ai"
                      ? "bg-sky-500/20 text-sky-300 border border-sky-400/30"
                      : "text-zinc-400 hover:text-white border border-transparent"
                  }`}
                >
                  1. AI Prompt
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewStage("user")}
                  className={`rounded-lg px-3 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                    previewStage === "user"
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                      : "text-zinc-400 hover:text-white border border-transparent"
                  }`}
                >
                  2. Live Acoustics
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewStage("audit")}
                  className={`rounded-lg px-3 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                    previewStage === "audit"
                      ? "bg-purple-500/20 text-purple-300 border border-purple-400/30"
                      : "text-zinc-400 hover:text-white border border-transparent"
                  }`}
                >
                  3. STAR Rewrite
                </button>
              </div>
            </div>

            {/* Studio Split Content */}
            <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              {/* Left: Animated Canvas Orb + Live Telemetry */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-black/35 p-6 relative">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold mb-2 border ${
                    previewStage === "ai"
                      ? "border-sky-500/30 bg-sky-500/10 text-sky-300"
                      : previewStage === "user"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : "border-purple-500/30 bg-purple-500/10 text-purple-300"
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current animate-ping" />
                  {previewStage === "ai"
                    ? "Elena (Staff Eng) Speaking..."
                    : previewStage === "user"
                    ? "Recording Candidate Audio..."
                    : "Evaluating STAR & Pacing..."}
                </span>

                <VoiceOrbCanvas mode={orbMode} audioLevel={0.62} size={220} />

                <div className="w-full grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-white/10 text-center">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">Pace</div>
                    <div className="text-sm font-black text-emerald-400">148 WPM</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">Latency</div>
                    <div className="text-sm font-black text-sky-400">1.6s</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">Fillers</div>
                    <div className="text-sm font-black text-amber-400">5 Hits</div>
                  </div>
                </div>
              </div>

              {/* Right: Transcript Highlighter & Scorecard */}
              <div className="lg:col-span-7 space-y-4">
                {previewStage === "ai" && (
                  <div className="rounded-2xl border border-sky-500/25 bg-sky-500/[0.05] p-5 space-y-3">
                    <div className="text-xs font-bold uppercase tracking-wider text-sky-400">
                      Adaptive Technical Drill-Down Question
                    </div>
                    <p className="text-base sm:text-lg font-semibold text-white leading-relaxed">
                      &ldquo;Walk me through a complex production bottleneck or latency spike you personally diagnosed. What alternatives did you rule out and what measurable impact followed?&rdquo;
                    </p>
                    <div className="pt-2 flex flex-wrap gap-2 text-[11px] text-zinc-400">
                      <span className="rounded-md bg-white/[0.05] border border-white/10 px-2.5 py-1">
                        Rubric: First-Person Ownership
                      </span>
                      <span className="rounded-md bg-white/[0.05] border border-white/10 px-2.5 py-1">
                        Barge-In Enabled
                      </span>
                      <span className="rounded-md bg-white/[0.05] border border-white/10 px-2.5 py-1">
                        Auto Follow-Up Trigger
                      </span>
                    </div>
                  </div>
                )}

                {previewStage === "user" && (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                        Live Speech Transcript & Filler Detection
                      </span>
                      <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                        Amber pills = Filler words caught live
                      </span>
                    </div>
                    <TranscriptHighlight
                      text={SAMPLE_SPOKEN_ANSWERS.realistic}
                      className="text-xs sm:text-sm text-zinc-200"
                    />
                  </div>
                )}

                {previewStage === "audit" && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row items-center gap-5 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                      <RadialScoreGauge score={84} label="Hire Signal" size={110} />
                      <div className="flex-1 w-full space-y-2">
                        {[
                          { label: "Situation", val: 88 },
                          { label: "Task", val: 82 },
                          { label: "Action", val: 86 },
                          { label: "Result (Metrics)", val: 94 },
                        ].map((row) => (
                          <div key={row.label} className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-zinc-300 font-semibold">{row.label}</span>
                              <span className="text-sky-400 font-bold">{row.val}%</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500"
                                style={{ width: `${row.val}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.04] p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Top-1% Gold Standard Rewrite (Zero Fillers)</span>
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyRewrite}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-white/[0.1] cursor-pointer"
                        >
                          {copiedRewrite ? (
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
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        {SAMPLE_SPOKEN_ANSWERS.strong}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
                  <span>Real-time Web Audio API + STAR Framework Engine</span>
                  <Link
                    href="/interview"
                    className="inline-flex items-center gap-1 font-bold text-sky-400 hover:text-sky-300"
                  >
                    <span>Launch This Interview Now</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* TELEMETRY STATS STRIP */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-6xl mx-auto">
          <div className="glass-panel rounded-2xl p-5 text-center">
            <div className="text-2xl sm:text-3xl font-black text-white">&lt; 550ms</div>
            <div className="text-xs text-zinc-400 mt-1">Adaptive Turn Transition</div>
          </div>
          <div className="glass-panel rounded-2xl p-5 text-center">
            <div className="text-2xl sm:text-3xl font-black text-sky-400">135–155</div>
            <div className="text-xs text-zinc-400 mt-1">Optimal WPM Calibration</div>
          </div>
          <div className="glass-panel rounded-2xl p-5 text-center">
            <div className="text-2xl sm:text-3xl font-black text-amber-400">11+ Signals</div>
            <div className="text-xs text-zinc-400 mt-1">Verbal Fillers Highlighted</div>
          </div>
          <div className="glass-panel rounded-2xl p-5 text-center">
            <div className="text-2xl sm:text-3xl font-black text-emerald-400">STAR + ROI</div>
            <div className="text-xs text-zinc-400 mt-1">Quantified Impact Audits</div>
          </div>
        </div>
      </section>

      {/* TARGET INTERVIEW TRACKS */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Trained on High-Signal Hiring Rubrics
          </h2>
          <p className="mt-2.5 text-sm text-zinc-400">
            Select your interview track and enter the voice studio configured for your target company bar.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {ROLE_TRACKS.map((track) => {
            const Icon = track.icon;
            return (
              <Link
                key={track.id}
                href={`/setup?round=${track.id}`}
                className="glass-panel glass-panel-hover rounded-2xl p-6 flex flex-col justify-between group"
              >
                <div>
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${track.color} mb-4`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-white group-hover:text-sky-300 transition-colors">
                    {track.title}
                  </h3>
                  <p className="mt-2 text-xs text-zinc-400 leading-relaxed">{track.subtitle}</p>
                </div>
                <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-sky-400">
                  <span>Configure Loop</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* CORE ENGINEERING & COACHING FEATURES */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-400">
              <Gauge className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-white">Live WPM & Thinking Latency</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Measure how fast you speak under stress and how many seconds elapse before you start answering, catching nervous rushing early.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-white">Verbal Filler Heatmap</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Automatically isolates distracting crutches like &ldquo;um&rdquo;, &ldquo;like&rdquo;, &ldquo;basically&rdquo;, and &ldquo;you know&rdquo; inline inside your exact transcript.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-white">Barge-In & Drill-Down Follow-Ups</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Just like real senior interviewers, PrepVoice drills into vague answers—asking about cache invalidation, scale limits, or quantified ROI.
            </p>
          </div>
        </div>
      </section>

      {/* BOTTOM CTA BANNER */}
      <section className="mx-auto max-w-5xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl border border-sky-500/30 bg-gradient-to-br from-[#0e1525] via-[#101223] to-[#170f24] p-8 sm:p-12 text-center overflow-hidden shadow-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-zinc-300 mb-4">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>No credit card needed for your first sessions</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            Your Next Interview Won&apos;t Feel Like the First Time.
          </h2>
          <p className="mt-3 text-sm text-zinc-300 max-w-xl mx-auto">
            Set up your target role in 15 seconds, run a voice mock session, and walk into the real call with sharper stories and calm pacing.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/setup"
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-sky-500/25 hover:brightness-110 transition-all"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Configure My Mock Interview</span>
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-6 py-3 text-sm font-semibold text-white hover:bg-white/[0.12] transition-all"
            >
              <Zap className="h-4 w-4 text-amber-400" />
              <span>View Pro Plans</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
