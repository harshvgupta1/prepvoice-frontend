export type RoundType = "behavioral" | "technical" | "system-design" | "executive";
export type CompanyStyle = "big-tech" | "startup" | "enterprise" | "general";
export type DifficultyLevel = "standard" | "pressure";

export interface InterviewConfig {
  id: string;
  roleTitle: string;
  companyStyle: CompanyStyle;
  roundType: RoundType;
  difficulty: DifficultyLevel;
  durationMinutes: 5 | 15 | 30;
  jobDescription?: string;
  interviewerVoice: "elena" | "marcus" | "priya";
  targetQuestion?: string;
}

export interface FillerWordHit {
  word: string;
  count: number;
}

export interface StarBreakdown {
  situation: number; // 0 - 100
  task: number;
  action: number;
  result: number;
}

export interface AnswerEvaluation {
  overallScore: number; // 0 - 100
  wpm: number;
  durationSeconds: number;
  latencySeconds: number;
  wordCount: number;
  fillerHits: FillerWordHit[];
  totalFillers: number;
  star: StarBreakdown;
  hasQuantifiedMetrics: boolean;
  strengths: string[];
  improvements: string[];
  goldStandardRewrite: string;
  followUpQuestion?: string;
}

export interface InterviewTurn {
  id: string;
  questionIndex: number;
  isFollowUp: boolean;
  question: string;
  userAnswer: string;
  timestamp: string;
  evaluation: AnswerEvaluation;
}

export interface InterviewSession {
  id: string;
  config: InterviewConfig;
  createdAt: string;
  completedAt: string;
  totalDurationSeconds: number;
  overallScore: number;
  verdict: "Strong Hire" | "Hire" | "Lean Hire" | "Needs Practice";
  avgWpm: number;
  avgLatencySeconds: number;
  totalFillers: number;
  fillerSummary: FillerWordHit[];
  starAverage: StarBreakdown;
  turns: InterviewTurn[];
  topStrengths: string[];
  priorityFixes: string[];
}

export interface QuestionBankItem {
  id: string;
  question: string;
  roleTag: string;
  companyTag: string;
  roundType: RoundType;
  difficulty: "Medium" | "Hard";
  tip: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  plan: "free" | "pro";
  freeSessionsUsed: number;
  freeSessionsLimit: number;
  freeMonthlyRemaining?: number;
  proExpiresAt?: string;
}
