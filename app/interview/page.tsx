"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Mic,
  MicOff,
  PhoneOff,
  Volume2,
  VolumeX,
  Zap,
  Sparkles,
  Send,
  AlertTriangle,
  Gauge,
  Clock,
  CheckCircle2,
  AudioWaveform,
  Play,
  SkipForward,
  Hand,
} from "lucide-react";
import { VoiceOrbCanvas, VoiceOrbMode } from "@/components/VoiceOrbCanvas";
import { TranscriptHighlight } from "@/components/TranscriptHighlight";
import {
  buildSessionSummary,
  companyStyleLabel,
  evaluateAnswer,
  FILLER_PHRASES,
  formatDurationClock,
  generateQuestionsForConfig,
  roundTypeLabel,
  SAMPLE_SPOKEN_ANSWERS,
} from "@/lib/starAnalyzer";
import { getActiveConfig, saveCompletedSession } from "@/lib/storage";
import { apiRequest, getAuthToken, WS_INTERVIEW_URL } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { FeatureGate } from "@/components/FeatureGate";
import { AnswerEvaluation, InterviewConfig, InterviewTurn } from "@/types";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type StudioPhase = "ready" | "ai-speaking" | "user-listening" | "analyzing";

function LiveInterviewContent() {
  const router = useRouter();
  const { user, refreshUser, incrementSessionUsage } = useAuth();

  const [config, setConfig] = useState<InterviewConfig | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const [phase, setPhase] = useState<StudioPhase>("ready");

  // Active Turn State
  const [primaryIdx, setPrimaryIdx] = useState(0);
  const [isFollowUpTurn, setIsFollowUpTurn] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [turns, setTurns] = useState<InterviewTurn[]>([]);

  // Audio & Transcription Controls
  const [mutedAI, setMutedAI] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micAvailable, setMicAvailable] = useState(true);
  const [finalTranscript, setFinalTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [simulatingSpeech, setSimulatingSpeech] = useState(false);

  // Live Clocks
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [answerSeconds, setAnswerSeconds] = useState(0);
  const [thinkingLatency, setThinkingLatency] = useState<number>(1.5);
  const [sessionStartIso, setSessionStartIso] = useState<string>("");
  const [wsConnected, setWsConnected] = useState(false);

  // Refs for cleanup & audio timing
  const phaseStartedAtRef = useRef<number>(0);
  const firstWordAtRef = useRef<number | null>(null);
  const answerStartedAtRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number>(0);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const simIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const micActiveRef = useRef<boolean>(false);
  const wsRef = useRef<WebSocket | null>(null);
  const wsEvalResolverRef = useRef<((evalData: AnswerEvaluation) => void) | null>(null);

  useEffect(() => {
    micActiveRef.current = micActive;
  }, [micActive]);

  // Load config on client mount
  useEffect(() => {
    const timer = setTimeout(() => {
      const active = getActiveConfig();
      const qs = generateQuestionsForConfig(active);
      setConfig(active);
      setQuestions(qs);
      setCurrentQuestion(qs[0] || "Tell me about a challenging engineering problem you solved.");
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Connect WebSocket real-time interview channel with 24-hr JWT auth
  useEffect(() => {
    if (!config || !user) return;
    const token = getAuthToken();
    if (!token) return;

    let closedByCleanup = false;
    try {
      const ws = new WebSocket(`${WS_INTERVIEW_URL}?token=${encodeURIComponent(token)}`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (closedByCleanup) return;
        setWsConnected(true);
        ws.send(JSON.stringify({ type: "session.start", config }));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "session.ready" && Array.isArray(msg.questions) && msg.questions.length > 0) {
            setQuestions(msg.questions);
            setCurrentQuestion((prev) => prev || msg.questions[0]);
          } else if (msg.type === "turn.evaluated" && msg.evaluation) {
            if (wsEvalResolverRef.current) {
              wsEvalResolverRef.current(msg.evaluation);
              wsEvalResolverRef.current = null;
            }
          } else if (msg.type === "quota.exceeded") {
            refreshUser();
          } else if (msg.type === "auth.error" && msg.sessionExpired) {
            window.dispatchEvent(new CustomEvent("session-expired"));
          }
        } catch {}
      };

      ws.onclose = () => {
        if (!closedByCleanup) setWsConnected(false);
      };
      ws.onerror = () => {
        if (!closedByCleanup) setWsConnected(false);
      };
    } catch {}

    return () => {
      closedByCleanup = true;
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [config, user, refreshUser]);

  // Global & answer clocks
  useEffect(() => {
    if (phase === "ready") return;
    const interval = setInterval(() => {
      setSessionSeconds((s) => s + 1);
      if (phase === "user-listening") {
        setAnswerSeconds((a) => a + 1);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  const stopAudioCapture = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicActive(false);
    setMicLevel(0);
  }, []);

  const stopSimulation = useCallback(() => {
    if (simIntervalRef.current) {
      clearInterval(simIntervalRef.current);
      simIntervalRef.current = null;
    }
    setSimulatingSpeech(false);
  }, []);

  // Full cleanup on unmount
  useEffect(() => {
    return () => {
      stopAudioCapture();
      stopSimulation();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [stopAudioCapture, stopSimulation]);

  const startMicrophoneAndASR = useCallback(async () => {
    if (typeof window === "undefined") return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const bins = new Uint8Array(analyser.frequencyBinCount);
      setMicActive(true);
      setMicAvailable(true);

      const pumpLevel = () => {
        analyser.getByteFrequencyData(bins);
        let sum = 0;
        for (let i = 0; i < bins.length; i++) sum += bins[i];
        const normalized = Math.min(1, sum / bins.length / 80);
        setMicLevel(normalized);
        rafRef.current = requestAnimationFrame(pumpLevel);
      };
      rafRef.current = requestAnimationFrame(pumpLevel);

      // Start Web Speech API ASR if supported
      const WinSpeech =
        (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance })
          .webkitSpeechRecognition;

      if (WinSpeech) {
        const rec = new WinSpeech();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = "en-US";

        rec.onresult = (event) => {
          if (firstWordAtRef.current === null) {
            firstWordAtRef.current = Date.now();
            const lag = Number(
              ((firstWordAtRef.current - phaseStartedAtRef.current) / 1000).toFixed(1)
            );
            setThinkingLatency(Math.max(0.4, Math.min(8.5, lag)));
          }

          let interim = "";
          let addedFinal = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            if (res.isFinal) {
              addedFinal += res[0].transcript + " ";
            } else {
              interim += res[0].transcript;
            }
          }
          if (addedFinal) {
            setFinalTranscript((prev) => (prev + " " + addedFinal).trim());
          }
          setInterimTranscript(interim);
        };

        rec.onerror = () => {
          // Gracefully allow keyboard or demo input if recognition errors
        };

        rec.onend = () => {
          if (micActiveRef.current) {
            try {
              rec.start();
            } catch {}
          }
        };

        rec.start();
        recognitionRef.current = rec;
      }
    } catch {
      setMicAvailable(false);
      setMicActive(false);
    }
  }, []);

  const enterUserListening = useCallback(
    (activateMic: boolean) => {
      setPhase("user-listening");
      setAnswerSeconds(0);
      phaseStartedAtRef.current = Date.now();
      answerStartedAtRef.current = Date.now();
      firstWordAtRef.current = null;
      if (activateMic && micAvailable) {
        startMicrophoneAndASR();
      }
    },
    [micAvailable, startMicrophoneAndASR]
  );

  const speakQuestion = useCallback(
    (promptText: string, voiceId: InterviewConfig["interviewerVoice"]) => {
      stopAudioCapture();
      stopSimulation();
      setPhase("ai-speaking");

      if (mutedAI || typeof window === "undefined" || !("speechSynthesis" in window)) {
        // Silent/muted fallback timer so user can read prompt and answer quickly
        const timer = setTimeout(() => {
          enterUserListening(true);
        }, 1400);
        return () => clearTimeout(timer);
      }

      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(promptText);
      utter.pitch = voiceId === "marcus" ? 0.92 : voiceId === "priya" ? 1.08 : 1.02;
      utter.rate = 1.02;

      utter.onend = () => {
        enterUserListening(true);
      };
      utter.onerror = () => {
        enterUserListening(false);
      };

      window.speechSynthesis.speak(utter);
    },
    [mutedAI, enterUserListening, stopAudioCapture, stopSimulation]
  );

  const handleStartCall = () => {
    if (!config) return;
    setSessionStartIso(new Date().toISOString());
    speakQuestion(currentQuestion, config.interviewerVoice);
  };

  const handleBargeIn = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "session.barge_in" }));
    }
    enterUserListening(true);
  };

  const handleToggleMic = () => {
    if (micActive) {
      stopAudioCapture();
    } else {
      startMicrophoneAndASR();
    }
  };

  const handleSimulateSpokenAnswer = (variant: "realistic" | "strong") => {
    if (phase === "ai-speaking" && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    stopAudioCapture();
    stopSimulation();
    setPhase("user-listening");
    setFinalTranscript("");
    setInterimTranscript("");
    setAnswerSeconds(1);
    phaseStartedAtRef.current = Date.now() - 1600;
    answerStartedAtRef.current = Date.now();
    setThinkingLatency(1.6);
    setSimulatingSpeech(true);

    const words = SAMPLE_SPOKEN_ANSWERS[variant].split(" ");
    let idx = 0;

    simIntervalRef.current = setInterval(() => {
      idx += 3;
      const chunk = words.slice(0, idx).join(" ");
      setFinalTranscript(chunk);
      setMicLevel(0.35 + ((idx % 5) * 0.12));

      if (idx >= words.length) {
        stopSimulation();
        setMicLevel(0);
      }
    }, 110);
  };

  const finishAndRedirect = useCallback(
    async (finalTurns: InterviewTurn[]) => {
      if (!config) return;
      stopAudioCapture();
      stopSimulation();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }

      const safeTurns =
        finalTurns.length > 0
          ? finalTurns
          : [
              {
                id: `turn-fallback-${Date.now()}`,
                questionIndex: 0,
                isFollowUp: false,
                question: currentQuestion,
                userAnswer: SAMPLE_SPOKEN_ANSWERS.realistic,
                timestamp: new Date().toISOString(),
                evaluation: evaluateAnswer({
                  question: currentQuestion,
                  answer: SAMPLE_SPOKEN_ANSWERS.realistic,
                  durationSeconds: 36,
                  latencySeconds: 1.6,
                  config,
                  isFollowUp: false,
                }),
              },
            ];

      let sessionId = `sess-${Date.now()}`;
      const summary = buildSessionSummary({
        id: sessionId,
        config,
        turns: safeTurns,
        createdAt: sessionStartIso || new Date().toISOString(),
        completedAt: new Date().toISOString(),
        totalDurationSeconds: Math.max(45, sessionSeconds),
      });

      let savedRemotely = false;
      try {
        const res = await apiRequest<{ session: { id: string } }>("/interviews", {
          method: "POST",
          body: JSON.stringify(summary),
        });
        if (res.session?.id) {
          sessionId = res.session.id;
          summary.id = sessionId;
          savedRemotely = true;
        }
      } catch {}

      saveCompletedSession(summary);
      if (savedRemotely) {
        await refreshUser();
      } else {
        incrementSessionUsage();
      }
      router.push(`/report?id=${sessionId}`);
    },
    [
      config,
      currentQuestion,
      incrementSessionUsage,
      refreshUser,
      router,
      sessionSeconds,
      sessionStartIso,
      stopAudioCapture,
      stopSimulation,
    ]
  );

  const handleSubmitTurn = async () => {
    if (!config) return;
    const combined = `${finalTranscript} ${interimTranscript}`.trim();
    if (!combined) return;

    stopAudioCapture();
    stopSimulation();
    setPhase("analyzing");

    const elapsed = Math.max(8, answerSeconds || Math.round(combined.split(/\s+/).length / 2.3));

    const evaluateRemotely = async (): Promise<AnswerEvaluation> => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        return new Promise<AnswerEvaluation>((resolve) => {
          const fallbackTimer = setTimeout(() => {
            wsEvalResolverRef.current = null;
            resolve(
              evaluateAnswer({
                question: currentQuestion,
                answer: combined,
                durationSeconds: elapsed,
                latencySeconds: thinkingLatency,
                config,
                isFollowUp: isFollowUpTurn,
              })
            );
          }, 2200);

          wsEvalResolverRef.current = (remoteEval) => {
            clearTimeout(fallbackTimer);
            resolve(remoteEval);
          };

          wsRef.current?.send(
            JSON.stringify({
              type: "turn.submit",
              questionIndex: primaryIdx,
              isFollowUp: isFollowUpTurn,
              question: currentQuestion,
              answer: combined,
              durationSeconds: elapsed,
              latencySeconds: thinkingLatency,
              config,
            })
          );
        });
      }

      try {
        const restRes = await apiRequest<{ evaluation: AnswerEvaluation }>("/interviews/evaluate", {
          method: "POST",
          body: JSON.stringify({
            question: currentQuestion,
            answer: combined,
            durationSeconds: elapsed,
            latencySeconds: thinkingLatency,
            isFollowUp: isFollowUpTurn,
            config,
          }),
        });
        if (restRes?.evaluation) return restRes.evaluation;
      } catch {}

      return evaluateAnswer({
        question: currentQuestion,
        answer: combined,
        durationSeconds: elapsed,
        latencySeconds: thinkingLatency,
        config,
        isFollowUp: isFollowUpTurn,
      });
    };

    const evaluation = await evaluateRemotely();

    const newTurn: InterviewTurn = {
      id: `turn-${Date.now()}`,
      questionIndex: primaryIdx,
      isFollowUp: isFollowUpTurn,
      question: currentQuestion,
      userAnswer: combined,
      timestamp: new Date().toISOString(),
      evaluation,
    };

    const nextTurns = [...turns, newTurn];
    setTurns(nextTurns);
    setFinalTranscript("");
    setInterimTranscript("");

    setTimeout(() => {
      // Trigger contextual drill-down follow-up if primary turn generated one
      if (!isFollowUpTurn && evaluation.followUpQuestion) {
        setIsFollowUpTurn(true);
        setCurrentQuestion(evaluation.followUpQuestion);
        speakQuestion(evaluation.followUpQuestion, config.interviewerVoice);
        return;
      }

      // Advance to next primary question
      const nextPrimary = primaryIdx + 1;
      if (nextPrimary < questions.length) {
        setPrimaryIdx(nextPrimary);
        setIsFollowUpTurn(false);
        const nextPrompt = questions[nextPrimary];
        setCurrentQuestion(nextPrompt);
        speakQuestion(nextPrompt, config.interviewerVoice);
      } else {
        finishAndRedirect(nextTurns);
      }
    }, 500);
  };

  // Live metrics calculation for HUD
  const combinedText = `${finalTranscript} ${interimTranscript}`.trim();
  const liveWords = combinedText ? combinedText.split(/\s+/).length : 0;
  const liveWpm =
    liveWords > 3 ? Math.min(220, Math.round((liveWords / Math.max(4, answerSeconds)) * 60)) : 0;

  const liveFillerCount = FILLER_PHRASES.reduce((sum, phrase) => {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const m = combinedText.match(new RegExp(`\\b${escaped}\\b`, "gi"));
    return sum + (m ? m.length : 0);
  }, 0);

  const lastTurn = turns[turns.length - 1];
  const orbMode: VoiceOrbMode = phase === "ready" ? "idle" : phase;

  const personaName =
    config?.interviewerVoice === "marcus"
      ? "Marcus • VP of Product"
      : config?.interviewerVoice === "priya"
      ? "Priya • Hiring Manager"
      : "Elena • Staff Systems Engineer";

  if (!config) {
    return (
      <div className="p-16 text-center text-sm text-zinc-400">
        Initializing PrepVoice Acoustic Studio...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      {/* TOP STUDIO TELEMETRY BAR */}
      <div className="glass-panel rounded-2xl px-4 py-3 sm:px-6 flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400">
            <AudioWaveform className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-white">{config.roleTitle}</span>
              <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-bold text-indigo-300">
                {roundTypeLabel(config.roundType)}
              </span>
            </div>
            <div className="text-[11px] text-zinc-400">
              {companyStyleLabel(config.companyStyle)} • {personaName}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`hidden md:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold border ${
              wsConnected
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-white/10 bg-white/[0.03] text-zinc-400"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                wsConnected ? "bg-emerald-400 animate-pulse" : "bg-zinc-500"
              }`}
            />
            <span>{wsConnected ? "WS Live" : "Local Engine"}</span>
          </div>

          <div className="rounded-xl border border-white/10 bg-black/40 px-3 py-1.5 text-xs font-mono font-bold text-zinc-200 flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-sky-400" />
            <span>{formatDurationClock(sessionSeconds)}</span>
          </div>

          <div className="hidden sm:flex rounded-xl border border-white/10 bg-black/40 px-3 py-1.5 text-xs font-semibold text-zinc-300">
            Q{primaryIdx + 1}/{questions.length}
            {isFollowUpTurn && (
              <span className="ml-1.5 text-amber-400 font-bold">• Drill-Down</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMutedAI((m) => !m)}
            title={mutedAI ? "Unmute AI voice" : "Mute AI voice"}
            className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-zinc-300 hover:bg-white/[0.08] cursor-pointer"
          >
            {mutedAI ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-sky-400" />}
          </button>

          <button
            type="button"
            onClick={() => finishAndRedirect(turns)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600/90 hover:bg-rose-500 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-rose-600/20 transition-all cursor-pointer"
          >
            <PhoneOff className="h-3.5 w-3.5" />
            <span>End & Score</span>
          </button>
        </div>
      </div>

      {/* MAIN STUDIO CHAMBER */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT/CENTER: Acoustic Orb + AI Prompt */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-6 flex flex-col items-center justify-between relative overflow-hidden">
          <div className="w-full flex items-center justify-between">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold border ${
                phase === "ai-speaking"
                  ? "border-sky-500/30 bg-sky-500/10 text-sky-300"
                  : phase === "user-listening"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : phase === "analyzing"
                  ? "border-purple-500/30 bg-purple-500/10 text-purple-300"
                  : "border-white/15 bg-white/5 text-zinc-300"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full bg-current ${
                  phase !== "ready" ? "animate-ping" : ""
                }`}
              />
              <span>
                {phase === "ready"
                  ? "Studio Ready"
                  : phase === "ai-speaking"
                  ? "Interviewer Speaking..."
                  : phase === "user-listening"
                  ? micActive
                    ? "Mic Live — Listening..."
                    : "Your Turn to Respond"
                  : "Evaluating STAR & Acoustics..."}
              </span>
            </span>

            {phase === "ai-speaking" && (
              <button
                type="button"
                onClick={handleBargeIn}
                className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-300 hover:bg-amber-500/25 transition-all cursor-pointer"
              >
                <Hand className="h-3 w-3" />
                <span>Interrupt (Barge-In)</span>
              </button>
            )}
          </div>

          {/* Canvas Voice Orb */}
          <div className="my-4 relative flex items-center justify-center">
            <VoiceOrbCanvas mode={orbMode} audioLevel={micLevel} size={270} />
            {phase === "ready" && (
              <div className="absolute inset-0 flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleStartCall}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 px-6 py-3.5 text-sm font-bold text-white shadow-2xl shadow-indigo-600/50 hover:scale-105 transition-transform cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-white" />
                  <span>Join Voice Call</span>
                </button>
              </div>
            )}
          </div>

          {/* Live Acoustic Telemetry Mini-Gauges */}
          <div className="w-full grid grid-cols-3 gap-2.5 pt-4 border-t border-white/10">
            <div className="rounded-xl border border-white/10 bg-black/40 p-2.5 text-center">
              <div className="text-[10px] uppercase tracking-wider text-zinc-500 flex items-center justify-center gap-1">
                <Gauge className="h-3 w-3 text-sky-400" />
                <span>Pace</span>
              </div>
              <div
                className={`text-sm font-black mt-0.5 ${
                  liveWpm === 0
                    ? "text-zinc-500"
                    : liveWpm >= 120 && liveWpm <= 165
                    ? "text-emerald-400"
                    : "text-amber-400"
                }`}
              >
                {liveWpm > 0 ? `${liveWpm} WPM` : "--"}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/40 p-2.5 text-center">
              <div className="text-[10px] uppercase tracking-wider text-zinc-500 flex items-center justify-center gap-1">
                <AlertTriangle className="h-3 w-3 text-amber-400" />
                <span>Fillers</span>
              </div>
              <div
                className={`text-sm font-black mt-0.5 ${
                  liveFillerCount > 2 ? "text-amber-400" : "text-zinc-200"
                }`}
              >
                {liveFillerCount}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/40 p-2.5 text-center">
              <div className="text-[10px] uppercase tracking-wider text-zinc-500">Latency</div>
              <div className="text-sm font-black text-sky-400 mt-0.5">
                {phase === "ready" ? "--" : `${thinkingLatency}s`}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Current Question, Live Transcript & Quick Demo Controls */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Active Question Prompt */}
          <div className="glass-panel rounded-3xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span
                className={`text-xs font-bold uppercase tracking-wider ${
                  isFollowUpTurn ? "text-amber-400" : "text-sky-400"
                }`}
              >
                {isFollowUpTurn
                  ? "Follow-Up Pressure Drill-Down"
                  : `Question ${primaryIdx + 1} of ${questions.length}`}
              </span>
              {phase !== "ready" && (
                <button
                  type="button"
                  onClick={() => speakQuestion(currentQuestion, config.interviewerVoice)}
                  className="text-[11px] font-semibold text-zinc-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="h-3 w-3" />
                  <span>Replay Audio</span>
                </button>
              )}
            </div>

            <p className="text-base sm:text-lg font-bold text-white leading-relaxed">
              &ldquo;{currentQuestion}&rdquo;
            </p>
          </div>

          {/* Last Turn Micro-Feedback Toast */}
          {lastTurn && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-300 font-semibold">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  Previous turn scored <strong>{lastTurn.evaluation.overallScore}%</strong> (
                  {lastTurn.evaluation.wpm} WPM • {lastTurn.evaluation.totalFillers} fillers)
                </span>
              </div>
              <span className="text-[11px] text-emerald-400/80">
                STAR Action: {lastTurn.evaluation.star.action}%
              </span>
            </div>
          )}

          {/* Candidate Response Transcript & Hybrid Input */}
          <div className="glass-panel rounded-3xl p-6 flex-1 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Live Spoken / Edited Transcript
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={phase === "ready" || phase === "analyzing"}
                    onClick={() => handleSimulateSpokenAnswer("realistic")}
                    className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/20 disabled:opacity-40 transition-all cursor-pointer"
                  >
                    <Zap className="h-3 w-3 inline mr-1" />
                    Simulate Answer
                  </button>
                  <button
                    type="button"
                    disabled={phase === "ready" || phase === "analyzing"}
                    onClick={() => handleSimulateSpokenAnswer("strong")}
                    className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-40 transition-all cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3 inline mr-1" />
                    Top-1% Sample
                  </button>
                </div>
              </div>

              {/* Highlighted Live Transcript Box */}
              {combinedText && (
                <div className="rounded-xl border border-white/10 bg-black/40 p-3.5 max-h-36 overflow-y-auto">
                  <TranscriptHighlight text={combinedText} className="text-xs text-zinc-200" />
                </div>
              )}

              {/* Direct Input / Refinement Box */}
              <textarea
                rows={4}
                disabled={phase === "ready" || phase === "analyzing"}
                value={finalTranscript}
                onChange={(e) => {
                  if (firstWordAtRef.current === null && e.target.value.trim()) {
                    firstWordAtRef.current = Date.now();
                  }
                  setFinalTranscript(e.target.value);
                }}
                placeholder={
                  phase === "ready"
                    ? 'Click "Join Voice Call" on the orb to begin...'
                    : micActive
                    ? "Speak naturally into your mic — words stream here live, or edit/type directly..."
                    : "Type your answer here, click Mic On, or click 'Simulate Answer' above to demo..."
                }
                className="w-full rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-xs sm:text-sm text-white placeholder-zinc-500 focus:border-sky-500 focus:outline-none disabled:opacity-50"
              />
            </div>

            {/* Bottom Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={phase === "ready" || phase === "analyzing"}
                  onClick={handleToggleMic}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border transition-all cursor-pointer disabled:opacity-40 ${
                    micActive
                      ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300 shadow-md shadow-emerald-500/10"
                      : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]"
                  }`}
                >
                  {micActive ? <Mic className="h-4 w-4 animate-pulse" /> : <MicOff className="h-4 w-4" />}
                  <span>
                    {simulatingSpeech
                      ? "Streaming Voice..."
                      : micActive
                      ? "Mic Listening"
                      : micAvailable
                      ? "Enable Mic"
                      : "Mic Unavailable"}
                  </span>
                </button>

                {turns.length > 0 && phase !== "analyzing" && (
                  <button
                    type="button"
                    onClick={() => finishAndRedirect(turns)}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs font-semibold text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    <span>Finish Early</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                disabled={!combinedText || phase === "ready" || phase === "analyzing"}
                onClick={handleSubmitTurn}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-lg shadow-indigo-600/25 hover:brightness-110 disabled:opacity-40 transition-all cursor-pointer"
              >
                <span>{phase === "analyzing" ? "Scoring STAR..." : "Submit Response"}</span>
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LiveInterviewPage() {
  return (
    <FeatureGate featureName="Voice Interview Room" redirectPath="/interview" requireQuota>
      <LiveInterviewContent />
    </FeatureGate>
  );
}
