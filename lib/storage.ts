import { InterviewConfig, InterviewSession } from "@/types";
import { DEMO_SESSIONS } from "./starAnalyzer";

const CONFIG_KEY = "prepvoice_active_config";
const SESSIONS_KEY = "prepvoice_sessions";

export const DEFAULT_CONFIG: InterviewConfig = {
  id: "cfg-default",
  roleTitle: "Senior Full Stack Engineer",
  companyStyle: "big-tech",
  roundType: "technical",
  difficulty: "pressure",
  durationMinutes: 15,
  interviewerVoice: "elena",
  jobDescription: "",
};

export function saveActiveConfig(config: InterviewConfig): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  } catch {}
}

export function getActiveConfig(): InterviewConfig {
  if (typeof window === "undefined") return DEFAULT_CONFIG;
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (raw) {
      return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
    }
  } catch {}
  return DEFAULT_CONFIG;
}

export function getStoredSessions(): InterviewSession[] {
  if (typeof window === "undefined") return DEMO_SESSIONS;
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(DEMO_SESSIONS));
      return DEMO_SESSIONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEMO_SESSIONS;
  } catch {
    return DEMO_SESSIONS;
  }
}

export function saveCompletedSession(session: InterviewSession): void {
  if (typeof window === "undefined") return;
  try {
    const current = getStoredSessions();
    const filtered = current.filter((s) => s.id !== session.id);
    localStorage.setItem(SESSIONS_KEY, JSON.stringify([session, ...filtered]));
  } catch {}
}

export function getSessionById(id: string): InterviewSession | undefined {
  const sessions = getStoredSessions();
  return sessions.find((s) => s.id === id) || sessions[0];
}

export function deleteStoredSession(id: string): InterviewSession[] {
  if (typeof window === "undefined") return DEMO_SESSIONS;
  try {
    const updated = getStoredSessions().filter((s) => s.id !== id);
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}
