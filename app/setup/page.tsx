"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mic,
  MicOff,
  Volume2,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  SlidersHorizontal,
  Briefcase,
  Building2,
  Clock,
  Flame,
  FileText,
  AudioWaveform,
} from "lucide-react";
import { CompanyStyle, DifficultyLevel, InterviewConfig, RoundType } from "@/types";
import { saveActiveConfig, getActiveConfig } from "@/lib/storage";
import { extractKeywordsFromJD } from "@/lib/starAnalyzer";
import { FeatureGate } from "@/components/FeatureGate";

const ROLE_PRESETS = [
  "Senior Full Stack Engineer",
  "Frontend Platform Engineer",
  "Backend Systems Engineer",
  "Product Manager",
  "AI / ML Engineer",
];

const SAMPLE_JD = `Senior Full Stack Engineer (Next.js, Node.js, Redis, PostgreSQL)
- Architect low-latency APIs and real-time WebSocket pipelines
- Optimize complex SQL queries and distributed caching
- Lead end-to-end feature delivery with strong observability & security`;

const VOICE_PERSONAS: {
  id: InterviewConfig["interviewerVoice"];
  name: string;
  title: string;
  tone: string;
  pitch: number;
  rate: number;
}[] = [
  {
    id: "elena",
    name: "Elena",
    title: "Staff Systems Engineer",
    tone: "Direct, technical, architectural trade-offs",
    pitch: 1.05,
    rate: 1.0,
  },
  {
    id: "marcus",
    name: "Marcus",
    title: "VP of Product",
    tone: "Analytical, ROI & prioritization focused",
    pitch: 0.9,
    rate: 0.98,
  },
  {
    id: "priya",
    name: "Priya",
    title: "Engineering Hiring Manager",
    tone: "Warm, structured STAR behavioral depth",
    pitch: 1.1,
    rate: 1.0,
  },
];

function SetupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [roleTitle, setRoleTitle] = useState("Senior Full Stack Engineer");
  const [companyStyle, setCompanyStyle] = useState<CompanyStyle>("big-tech");
  const [roundType, setRoundType] = useState<RoundType>("technical");
  const [difficulty, setDifficulty] = useState<DifficultyLevel>("pressure");
  const [durationMinutes, setDurationMinutes] = useState<5 | 15 | 30>(15);
  const [voice, setVoice] = useState<InterviewConfig["interviewerVoice"]>("elena");
  const [jobDescription, setJobDescription] = useState("");
  const [targetQuestion, setTargetQuestion] = useState<string | undefined>(undefined);

  // Mic Test state
  const [micTesting, setMicTesting] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micStatus, setMicStatus] = useState<"untested" | "ready" | "denied">("untested");
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const saved = getActiveConfig();
      const roundParam = searchParams.get("round") as RoundType | null;
      const roleParam = searchParams.get("role");
      const questionParam = searchParams.get("question");

      setRoleTitle(roleParam || saved.roleTitle);
      setCompanyStyle(saved.companyStyle);
      setRoundType(
        roundParam && ["behavioral", "technical", "system-design", "executive"].includes(roundParam)
          ? roundParam
          : saved.roundType
      );
      setDifficulty(saved.difficulty);
      setDurationMinutes(saved.durationMinutes);
      setVoice(saved.interviewerVoice);
      setJobDescription(saved.jobDescription || "");
      if (questionParam) {
        setTargetQuestion(questionParam);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [searchParams]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const stopMicTest = () => {
    cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicTesting(false);
    setMicLevel(0);
  };

  const toggleMicTest = async () => {
    if (micTesting) {
      stopMicTest();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      setMicTesting(true);
      setMicStatus("ready");

      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        setMicLevel(Math.min(100, Math.round((avg / 90) * 100)));
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setMicStatus("denied");
      setMicTesting(false);
    }
  };

  const playVoiceSample = (personaId: InterviewConfig["interviewerVoice"]) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const persona = VOICE_PERSONAS.find((p) => p.id === personaId) || VOICE_PERSONAS[0];
    const utter = new SpeechSynthesisUtterance(
      `Hi, I am ${persona.name}, your ${persona.title} interviewer today. Whenever you are ready, let's dive in.`
    );
    utter.pitch = persona.pitch;
    utter.rate = persona.rate;
    window.speechSynthesis.speak(utter);
  };

  const handleLaunchRoom = (e: React.FormEvent) => {
    e.preventDefault();
    stopMicTest();
    const config: InterviewConfig = {
      id: `cfg-${Date.now()}`,
      roleTitle: roleTitle.trim() || "Software Engineer",
      companyStyle,
      roundType,
      difficulty,
      durationMinutes,
      interviewerVoice: voice,
      jobDescription: jobDescription.trim(),
      targetQuestion,
    };
    saveActiveConfig(config);
    router.push("/interview");
  };

  const detectedKeywords = extractKeywordsFromJD(jobDescription);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3.5 py-1 text-xs font-semibold text-sky-300 mb-3">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Pre-Flight Interview Configurator</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Calibrate Your AI Voice Interview
        </h1>
        <p className="mt-1.5 text-sm text-zinc-400">
          Tailor the interviewer&apos;s rubric, question style, and pressure intensity before entering the live chamber.
        </p>
      </div>

      <form onSubmit={handleLaunchRoom} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Configuration Controls */}
        <div className="lg:col-span-8 space-y-6">
          {targetQuestion && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  Selected Focus Question
                </span>
                <p className="mt-1 text-xs sm:text-sm font-semibold text-white">{targetQuestion}</p>
              </div>
              <button
                type="button"
                onClick={() => setTargetQuestion(undefined)}
                className="text-xs text-zinc-400 hover:text-white shrink-0 cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}

          {/* Role Title */}
          <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Briefcase className="h-4 w-4 text-sky-400" />
              <span>1. Target Role Title</span>
            </div>
            <input
              type="text"
              required
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="e.g. Senior Full Stack Engineer"
              className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-sky-500 focus:outline-none"
            />
            <div className="flex flex-wrap gap-2">
              {ROLE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setRoleTitle(preset)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-all cursor-pointer ${
                    roleTitle === preset
                      ? "border-sky-500/50 bg-sky-500/15 text-sky-300"
                      : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Round Type & Company Bar */}
          <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-5">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-white mb-3">
                <AudioWaveform className="h-4 w-4 text-indigo-400" />
                <span>2. Interview Loop Format</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { id: "behavioral", title: "Behavioral (STAR)", desc: "Leadership, conflict & ownership" },
                  { id: "technical", title: "Technical Deep Dive", desc: "Bottlenecks, bugs & trade-offs" },
                  { id: "system-design", title: "System Design", desc: "Scaling, caching & queues" },
                  { id: "executive", title: "Product & Strategy", desc: "Prioritization, churn & ROI" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRoundType(opt.id as RoundType)}
                    className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                      roundType === opt.id
                        ? "border-sky-500/60 bg-sky-500/10 shadow-md shadow-sky-500/10"
                        : "border-white/10 bg-white/[0.02] hover:border-white/20"
                    }`}
                  >
                    <div className="text-xs font-bold text-white">{opt.title}</div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-300 mb-2">
                  <Building2 className="h-3.5 w-3.5 text-zinc-400" />
                  <span>Company Bar</span>
                </div>
                <select
                  value={companyStyle}
                  onChange={(e) => setCompanyStyle(e.target.value as CompanyStyle)}
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                >
                  <option value="big-tech">Big Tech / FAANG Bar</option>
                  <option value="startup">High-Growth Startup (0-to-1)</option>
                  <option value="enterprise">FinTech / Enterprise</option>
                  <option value="general">General Behavioral</option>
                </select>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-300 mb-2">
                  <Flame className="h-3.5 w-3.5 text-amber-400" />
                  <span>Follow-Up Pressure</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDifficulty("standard")}
                    className={`rounded-xl border py-2 text-xs font-bold transition-all cursor-pointer ${
                      difficulty === "standard"
                        ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                        : "border-white/10 bg-white/[0.02] text-zinc-400"
                    }`}
                  >
                    Supportive
                  </button>
                  <button
                    type="button"
                    onClick={() => setDifficulty("pressure")}
                    className={`rounded-xl border py-2 text-xs font-bold transition-all cursor-pointer ${
                      difficulty === "pressure"
                        ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
                        : "border-white/10 bg-white/[0.02] text-zinc-400"
                    }`}
                  >
                    Drill-Down
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Voice Persona & Duration */}
          <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Volume2 className="h-4 w-4 text-purple-400" />
                <span>3. AI Interviewer Voice Persona</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                <Clock className="h-3.5 w-3.5" />
                <span>Duration:</span>
                {([5, 15, 30] as const).map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDurationMinutes(mins)}
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                      durationMinutes === mins
                        ? "bg-indigo-600 text-white"
                        : "bg-white/[0.05] text-zinc-400 hover:text-white"
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {VOICE_PERSONAS.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setVoice(p.id)}
                  className={`rounded-xl border p-3.5 transition-all cursor-pointer ${
                    voice === p.id
                      ? "border-purple-500/60 bg-purple-500/10"
                      : "border-white/10 bg-white/[0.02] hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{p.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setVoice(p.id);
                        playVoiceSample(p.id);
                      }}
                      className="rounded-lg bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-sky-300 hover:bg-white/[0.12] cursor-pointer"
                    >
                      Preview
                    </button>
                  </div>
                  <div className="text-[11px] font-medium text-indigo-300 mt-0.5">{p.title}</div>
                  <div className="text-[10px] text-zinc-400 mt-1 leading-snug">{p.tone}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Optional Target Job Description */}
          <div className="glass-panel rounded-2xl p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <FileText className="h-4 w-4 text-emerald-400" />
                <span>4. Target Job Description (Optional)</span>
              </div>
              <button
                type="button"
                onClick={() => setJobDescription(SAMPLE_JD)}
                className="text-xs font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
              >
                Load Sample JD
              </button>
            </div>
            <textarea
              rows={3}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the target job description to inject role-specific keywords into your mock questions..."
              className="w-full rounded-xl border border-white/10 bg-black/40 p-3 text-xs text-white placeholder-zinc-500 focus:border-sky-500 focus:outline-none"
            />
            {detectedKeywords.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-zinc-400">Detected Focus Stack:</span>
                {detectedKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-semibold text-emerald-300"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Pre-Flight Mic Check & Launch */}
        <div className="lg:col-span-4 space-y-5">
          <div className="glass-panel rounded-2xl p-6 sticky top-24 space-y-5">
            <div>
              <h3 className="text-base font-bold text-white">Pre-Flight Audio Check</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Verify your microphone level now, or use 1-click Demo Voice Simulator inside the room.
              </p>
            </div>

            {/* Mic level bar */}
            <div className="rounded-xl border border-white/10 bg-black/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  {micTesting ? (
                    <Mic className="h-4 w-4 text-emerald-400 animate-pulse" />
                  ) : (
                    <MicOff className="h-4 w-4 text-zinc-400" />
                  )}
                  <span className="text-zinc-200">
                    {micTesting
                      ? "Listening — speak normally..."
                      : micStatus === "ready"
                      ? "Microphone calibrated"
                      : micStatus === "denied"
                      ? "Mic blocked — Demo mode ready"
                      : "Microphone untested"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={toggleMicTest}
                  className="rounded-lg border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/[0.12] cursor-pointer"
                >
                  {micTesting ? "Stop" : "Test Mic"}
                </button>
              </div>

              <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-sky-500 to-indigo-500 transition-all duration-75"
                  style={{ width: `${micLevel}%` }}
                />
              </div>
            </div>

            {/* Session Summary */}
            <div className="space-y-2 border-t border-white/10 pt-4 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-400">Target Role:</span>
                <span className="font-bold text-white text-right max-w-[180px] truncate">{roleTitle}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Questions:</span>
                <span className="font-bold text-sky-300">
                  {durationMinutes === 5 ? "3 Core" : durationMinutes === 15 ? "4 Core" : "5 Core"} + Follow-ups
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Intensity:</span>
                <span className="font-bold text-amber-300 capitalize">{difficulty}</span>
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 py-3.5 text-sm font-bold text-white shadow-xl shadow-indigo-600/30 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>Enter Voice Chamber</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="flex items-start gap-2 text-[11px] text-zinc-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span>Full STAR + acoustic telemetry scorecard generated automatically when session ends.</span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function SetupPage() {
  return (
    <FeatureGate featureName="Interview Studio Setup" redirectPath="/setup" requireQuota>
      <Suspense fallback={<div className="p-12 text-center text-sm text-zinc-400">Loading Interview Setup...</div>}>
        <SetupContent />
      </Suspense>
    </FeatureGate>
  );
}
