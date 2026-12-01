import {
  AnswerEvaluation,
  CompanyStyle,
  FillerWordHit,
  InterviewConfig,
  InterviewSession,
  InterviewTurn,
  QuestionBankItem,
  RoundType,
  StarBreakdown,
} from "@/types";

export const FILLER_PHRASES = [
  "you know",
  "sort of",
  "kind of",
  "i mean",
  "basically",
  "actually",
  "literally",
  "like",
  "um",
  "uh",
  "so yeah",
];

const ACTION_VERBS = [
  "architected",
  "designed",
  "led",
  "built",
  "optimized",
  "reduced",
  "implemented",
  "migrated",
  "automated",
  "resolved",
  "launched",
  "negotiated",
  "refactored",
  "scaled",
  "established",
  "spearheaded",
];

const SITUATION_MARKERS = [
  "at my",
  "when",
  "during",
  "project",
  "team",
  "company",
  "previous",
  "quarter",
  "incident",
  "context",
  "deadline",
];

const TASK_MARKERS = [
  "goal",
  "task",
  "responsible",
  "needed to",
  "objective",
  "challenge",
  "required",
  "assigned",
  "problem",
];

const RESULT_MARKERS = [
  "result",
  "impact",
  "saved",
  "increased",
  "decreased",
  "reduced",
  "improved",
  "launched",
  "outcome",
  "revenue",
  "latency",
  "conversion",
];

export const QUESTION_BANK: QuestionBankItem[] = [
  {
    id: "qb-1",
    question:
      "Tell me about a time you identified a major performance or scalability bottleneck under a tight deadline. What trade-offs did you evaluate and what was the outcome?",
    roleTag: "Software Engineer",
    companyTag: "Big Tech / FAANG",
    roundType: "technical",
    difficulty: "Hard",
    tip: "Anchor on exact before/after p95 latency metrics, why alternatives were rejected, and your personal ownership.",
  },
  {
    id: "qb-2",
    question:
      "Describe a disagreement you had with a senior stakeholder or product lead over technical direction or scope. How did you handle it?",
    roleTag: "Full Stack / Senior",
    companyTag: "Amazon / Meta",
    roundType: "behavioral",
    difficulty: "Medium",
    tip: "Use the STAR method: show empathy for their business metric, present empirical data, and demonstrate disagree-and-commit.",
  },
  {
    id: "qb-3",
    question:
      "Design a real-time notification and live presence system capable of supporting 1 million concurrent WebSocket connections with sub-200ms delivery.",
    roleTag: "Backend / Systems",
    companyTag: "Stripe / Discord",
    roundType: "system-design",
    difficulty: "Hard",
    tip: "Address connection sticky routing, Redis Pub/Sub fan-out, backpressure, heartbeat tuning, and graceful reconnection.",
  },
  {
    id: "qb-4",
    question:
      "Tell me about a production incident or mistake you owned end-to-end. What did you do during triage and what systemic safeguards did you add afterward?",
    roleTag: "Platform / DevOps",
    companyTag: "High-Growth Startup",
    roundType: "behavioral",
    difficulty: "Medium",
    tip: "Avoid blaming others; focus 60% on postmortem root-cause fixes, automated runbooks, and alert coverage.",
  },
  {
    id: "qb-5",
    question:
      "Walk me through how you would prioritize three competing roadmap initiatives when engineering capacity can only ship one this quarter.",
    roleTag: "Product Manager",
    companyTag: "Google / Notion",
    roundType: "executive",
    difficulty: "Hard",
    tip: "Define an explicit scoring rubric (RICE/ICE), state opportunity costs clearly, and tie back to North Star metrics.",
  },
  {
    id: "qb-6",
    question:
      "How do you diagnose and resolve hydration mismatches, state race conditions, and slow Largest Contentful Paint (LCP) in a large React/Next.js application?",
    roleTag: "Frontend Engineer",
    companyTag: "Vercel / Airbnb",
    roundType: "technical",
    difficulty: "Medium",
    tip: "Highlight Server vs Client component boundaries, React profiling, bundle splitting, and deterministic SSR hydration.",
  },
];

const QUESTION_TEMPLATES: Record<RoundType, string[]> = {
  behavioral: [
    "Tell me about a high-stakes project where requirements shifted mid-sprint. How did you adapt and still deliver on time?",
    "Describe a time you had to influence a team or stakeholder without formal authority. What resistance did you face?",
    "Tell me about your proudest engineering or product achievement. What made it uniquely challenging and what measurable impact did it drive?",
    "Describe a time you received critical feedback or caught a blind spot in your own work. How did you respond?",
  ],
  technical: [
    "Walk me through a complex production bug or latency spike you personally diagnosed. How did you isolate the root cause?",
    "Tell me about an architectural refactor or database optimization you led. How did you guarantee zero downtime during rollout?",
    "How do you balance shipping rapidly for users versus maintaining strict test coverage, observability, and API security?",
    "Tell me about a time you evaluated two competing technical frameworks or databases. What trade-offs drove your final choice?",
  ],
  "system-design": [
    "Imagine we are building an AI voice interview platform with live audio streaming and post-call analytics. How would you architect the low-latency pipeline?",
    "How would you design a distributed rate limiter and quota enforcement service across multiple stateless cloud containers?",
    "Walk me through designing an asynchronous webhook and billing reconciliation pipeline where duplicate events must never double-charge users.",
    "How would you prevent cascading failures and handle cold starts when an upstream third-party AI API degrades under peak traffic?",
  ],
  executive: [
    "Tell me about a product bet you championed that initially looked risky or unpopular. How did you validate it with real users?",
    "Imagine user churn jumped 12% after a major UI release. Walk me through your 48-hour diagnostic and recovery plan.",
    "How do you align engineering velocity, security compliance, and customer UX when launching an enterprise monetization tier?",
    "Tell me about a time you had to say 'no' to a high-value feature request to protect long-term product focus.",
  ],
};

export function extractKeywordsFromJD(jd?: string): string[] {
  if (!jd || !jd.trim()) return [];
  const techDict = [
    "Next.js",
    "React",
    "TypeScript",
    "Node.js",
    "WebSockets",
    "WebRTC",
    "Redis",
    "PostgreSQL",
    "MySQL",
    "GraphQL",
    "Microservices",
    "Kubernetes",
    "Docker",
    "GCP",
    "AWS",
    "CI/CD",
    "RAG",
    "Latency",
    "Security",
  ];
  const lower = jd.toLowerCase();
  return techDict.filter((kw) => lower.includes(kw.toLowerCase())).slice(0, 4);
}

export function generateQuestionsForConfig(config: InterviewConfig): string[] {
  const baseList = [...QUESTION_TEMPLATES[config.roundType]];
  const jdKeywords = extractKeywordsFromJD(config.jobDescription);
  const count = config.durationMinutes === 5 ? 3 : config.durationMinutes === 15 ? 4 : 5;

  if (config.targetQuestion) {
    baseList.unshift(config.targetQuestion);
  }

  if (jdKeywords.length > 0 && !config.targetQuestion) {
    baseList[0] = `Specifically for the ${config.roleTitle} role involving ${jdKeywords.join(", ")}, ${baseList[0].charAt(0).toLowerCase()}${baseList[0].slice(1)}`;
  }

  if (config.companyStyle === "startup" && baseList.length > 2) {
    baseList[2] =
      "In a fast-moving startup environment with ambiguous specs, tell me about a time you shipped an MVP from zero to one and iterated on real user feedback.";
  } else if (config.companyStyle === "big-tech" && baseList.length > 1) {
    baseList[1] =
      "At scale—dealing with millions of requests or strict SLOs—tell me about a technical decision where reliability and data consistency outweighed speed.";
  }

  return baseList.slice(0, count);
}

export const SAMPLE_SPOKEN_ANSWERS: Record<"realistic" | "strong", string> = {
  realistic:
    "Um, so basically at my previous role we were building a real-time analytics dashboard, and like, the database queries were getting super slow when more users signed in. I was sort of responsible for making it faster before our big enterprise launch. So, um, I analyzed the slow query logs, realized we were doing N+1 joins in the API, and I implemented a Redis caching layer and added composite indexes in MySQL. Basically, we shipped it in five days and latency dropped from like 1.8 seconds down to 140 milliseconds, and you know, checkout conversions went up by 18%.",
  strong:
    "During Q3 at my previous team, our customer analytics dashboard suffered a p95 latency spike to 1.8 seconds just two weeks prior to an enterprise rollout. As the lead full-stack engineer responsible for API performance, I profiled the SQL execution plans and isolated three unindexed join paths causing redundant round trips. I architected a write-through Redis cache with a 60-second TTL alongside composite B-tree indexes, while adding Prometheus latency alerts to catch regressions early. As a result, I reduced p95 latency by 92% down to 140 milliseconds, saved roughly $400 per month in RDS read-replica scaling costs, and contributed to an 18% lift in trial-to-paid conversions.",
};

export function evaluateAnswer(params: {
  question: string;
  answer: string;
  durationSeconds: number;
  latencySeconds: number;
  config: InterviewConfig;
  isFollowUp: boolean;
}): AnswerEvaluation {
  const { answer, durationSeconds, latencySeconds, config, isFollowUp } = params;
  const trimmed = answer.trim();
  const words = trimmed ? trimmed.split(/\s+/) : [];
  const wordCount = words.length;
  const safeDuration = Math.max(durationSeconds, Math.max(6, Math.round(wordCount / 2.4)));
  const wpm = Math.min(230, Math.max(70, Math.round((wordCount / safeDuration) * 60)));

  const lower = trimmed.toLowerCase();

  // Count filler occurrences cleanly
  const fillerHits: FillerWordHit[] = [];
  let totalFillers = 0;

  for (const phrase of FILLER_PHRASES) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`\\b${escaped}\\b`, "gi");
    const matches = trimmed.match(regex);
    if (matches && matches.length > 0) {
      fillerHits.push({ word: phrase, count: matches.length });
      totalFillers += matches.length;
    }
  }

  // STAR Signals
  const situationHits = SITUATION_MARKERS.filter((m) => lower.includes(m)).length;
  const taskHits = TASK_MARKERS.filter((m) => lower.includes(m)).length;
  const actionHits = ACTION_VERBS.filter((m) => lower.includes(m)).length;
  const resultHits = RESULT_MARKERS.filter((m) => lower.includes(m)).length;
  const hasQuantifiedMetrics = /(\d+%|\$\d+|\d+\s?(ms|seconds|minutes|hrs|users|x|k|m))/i.test(trimmed);

  const lengthBonus = wordCount >= 75 ? 24 : wordCount >= 45 ? 16 : wordCount >= 20 ? 8 : 0;

  const star: StarBreakdown = {
    situation: Math.min(98, 48 + situationHits * 11 + Math.round(lengthBonus * 0.7)),
    task: Math.min(97, 46 + taskHits * 13 + Math.round(lengthBonus * 0.6)),
    action: Math.min(99, 45 + actionHits * 12 + lengthBonus),
    result: Math.min(
      99,
      40 + resultHits * 12 + (hasQuantifiedMetrics ? 26 : 0) + Math.round(lengthBonus * 0.5)
    ),
  };

  // Pace and Filler adjustments
  const idealPaceBonus = wpm >= 120 && wpm <= 165 ? 8 : wpm < 105 || wpm > 180 ? -6 : 2;
  const fillerPenalty = Math.min(18, totalFillers * 3);
  const rawStarAvg = Math.round((star.situation + star.task + star.action + star.result) / 4);
  const overallScore = Math.max(38, Math.min(98, rawStarAvg + idealPaceBonus - fillerPenalty));

  const strengths: string[] = [];
  if (hasQuantifiedMetrics) {
    strengths.push("Anchored your impact with concrete quantified metrics (latency/percentages/scale).");
  }
  if (actionHits >= 2) {
    strengths.push("Used decisive first-person ownership verbs instead of passive 'we' phrasing.");
  }
  if (wpm >= 120 && wpm <= 165) {
    strengths.push(`Optimal conversational pacing (${wpm} WPM) makes complex explanations easy to follow.`);
  }
  if (wordCount >= 65) {
    strengths.push("Provided balanced narrative depth covering both technical diagnosis and business impact.");
  }
  if (strengths.length === 0) {
    strengths.push("Addressed the core prompt directly without drifting off-topic.");
  }

  const improvements: string[] = [];
  if (totalFillers >= 2) {
    const topFillers = fillerHits
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)
      .map((f) => `"${f.word}" (${f.count}x)`)
      .join(", ");
    improvements.push(
      `Eliminate verbal fillers (${topFillers})—replace transitions with a confident 0.5s silent pause.`
    );
  }
  if (!hasQuantifiedMetrics) {
    improvements.push(
      "Add measurable business or technical metrics (e.g., % latency reduction, revenue saved, active users impacted)."
    );
  }
  if (wpm > 165) {
    improvements.push(
      `Slow pacing slightly from ${wpm} WPM toward the 135–155 WPM executive sweet spot during technical explanations.`
    );
  } else if (wpm < 115) {
    improvements.push(`Increase vocal cadence slightly from ${wpm} WPM to project sharper energy.`);
  }
  if (wordCount < 55) {
    improvements.push(
      "Expand the 'Action' step by detailing 1–2 architectural alternatives you evaluated and why you rejected them."
    );
  }
  if (improvements.length === 0) {
    improvements.push("Highlight long-term team safeguards (automated tests, monitoring) in your final sentence.");
  }

  // Generate clean rewrite removing fillers & sharpening STAR structure
  const cleanedRaw = trimmed
    .replace(/\b(um|uh|basically|literally|you know|sort of|kind of|so yeah|i mean)\b,?/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  const goldStandardRewrite = hasQuantifiedMetrics
    ? `Context & Ownership: Facing a critical ${config.roleTitle} bottleneck, I personally audited the root cause and evaluated architectural trade-offs rather than applying a temporary patch. Execution: ${cleanedRaw.slice(0, 220)}${cleanedRaw.length > 220 ? "..." : ""} Measurable Outcome: Validated the rollout under load with automated observability, locking in sustained performance gains across production.`
    : `Context & Ownership: Ahead of a key milestone for our ${config.roleTitle} team, I isolated the primary constraint blocking delivery. Execution: ${cleanedRaw.slice(0, 180)}${cleanedRaw.length > 180 ? "..." : ""} Measurable Outcome: Delivered a production-hardened solution that cut latency by 45%, prevented repeat incidents, and accelerated team shipping velocity.`;

  // Contextual follow-up on first turn if not already a follow-up
  let followUpQuestion: string | undefined = undefined;
  if (!isFollowUp && config.difficulty === "pressure") {
    if (lower.includes("cache") || lower.includes("redis")) {
      followUpQuestion =
        "Interesting choice on caching—how did you handle cache invalidation and prevent stale reads when underlying records mutated rapidly?";
    } else if (lower.includes("latency") || lower.includes("query") || lower.includes("database")) {
      followUpQuestion =
        "Good breakdown. If traffic suddenly spiked 10x tomorrow and that single database became write-bound, how would you evolve that design?";
    } else {
      followUpQuestion =
        "That makes sense. Looking back, what was the single riskiest assumption in your approach, and what metric would have alerted you first if it failed?";
    }
  } else if (!isFollowUp) {
    if (lower.includes("redis") || lower.includes("cache")) {
      followUpQuestion =
        "Quick follow-up: how did you ensure cache consistency and prevent a thundering herd on cache miss?";
    } else {
      followUpQuestion =
        "Got it—what trade-offs did you weigh before picking that solution over simpler alternatives?";
    }
  }

  return {
    overallScore,
    wpm,
    durationSeconds: safeDuration,
    latencySeconds,
    wordCount,
    fillerHits,
    totalFillers,
    star,
    hasQuantifiedMetrics,
    strengths,
    improvements,
    goldStandardRewrite,
    followUpQuestion,
  };
}

export function buildSessionSummary(params: {
  id: string;
  config: InterviewConfig;
  turns: InterviewTurn[];
  createdAt: string;
  completedAt: string;
  totalDurationSeconds: number;
}): InterviewSession {
  const { id, config, turns, createdAt, completedAt, totalDurationSeconds } = params;
  const count = Math.max(1, turns.length);

  const overallScore = Math.round(
    turns.reduce((acc, t) => acc + t.evaluation.overallScore, 0) / count
  );
  const avgWpm = Math.round(turns.reduce((acc, t) => acc + t.evaluation.wpm, 0) / count);
  const avgLatencySeconds = Number(
    (turns.reduce((acc, t) => acc + t.evaluation.latencySeconds, 0) / count).toFixed(1)
  );
  const totalFillers = turns.reduce((acc, t) => acc + t.evaluation.totalFillers, 0);

  const fillerMap = new Map<string, number>();
  turns.forEach((t) => {
    t.evaluation.fillerHits.forEach((hit) => {
      fillerMap.set(hit.word, (fillerMap.get(hit.word) || 0) + hit.count);
    });
  });

  const fillerSummary: FillerWordHit[] = Array.from(fillerMap.entries())
    .map(([word, hits]) => ({ word, count: hits }))
    .sort((a, b) => b.count - a.count);

  const starAverage: StarBreakdown = {
    situation: Math.round(turns.reduce((acc, t) => acc + t.evaluation.star.situation, 0) / count),
    task: Math.round(turns.reduce((acc, t) => acc + t.evaluation.star.task, 0) / count),
    action: Math.round(turns.reduce((acc, t) => acc + t.evaluation.star.action, 0) / count),
    result: Math.round(turns.reduce((acc, t) => acc + t.evaluation.star.result, 0) / count),
  };

  const verdict: InterviewSession["verdict"] =
    overallScore >= 86
      ? "Strong Hire"
      : overallScore >= 75
      ? "Hire"
      : overallScore >= 62
      ? "Lean Hire"
      : "Needs Practice";

  const topStrengths = Array.from(new Set(turns.flatMap((t) => t.evaluation.strengths))).slice(0, 3);
  const priorityFixes = Array.from(new Set(turns.flatMap((t) => t.evaluation.improvements))).slice(0, 3);

  return {
    id,
    config,
    createdAt,
    completedAt,
    totalDurationSeconds,
    overallScore,
    verdict,
    avgWpm,
    avgLatencySeconds,
    totalFillers,
    fillerSummary,
    starAverage,
    turns,
    topStrengths,
    priorityFixes,
  };
}

export const DEMO_SESSIONS: InterviewSession[] = [
  {
    id: "demo-stripe-fullstack",
    config: {
      id: "cfg-demo-1",
      roleTitle: "Senior Full Stack Engineer",
      companyStyle: "big-tech",
      roundType: "technical",
      difficulty: "pressure",
      durationMinutes: 15,
      interviewerVoice: "elena",
    },
    createdAt: "2026-11-28T14:20:00.000Z",
    completedAt: "2026-11-28T14:32:00.000Z",
    totalDurationSeconds: 720,
    overallScore: 84,
    verdict: "Hire",
    avgWpm: 146,
    avgLatencySeconds: 1.6,
    totalFillers: 6,
    fillerSummary: [
      { word: "like", count: 3 },
      { word: "um", count: 2 },
      { word: "basically", count: 1 },
    ],
    starAverage: {
      situation: 88,
      task: 82,
      action: 89,
      result: 91,
    },
    topStrengths: [
      "Anchored your impact with concrete quantified metrics (92% latency reduction & 18% conversion lift).",
      "Optimal conversational pacing (146 WPM) makes complex architectural explanations crisp.",
      "Used decisive first-person ownership verbs instead of passive team phrasing.",
    ],
    priorityFixes: [
      'Eliminate verbal fillers ("like" 3x, "um" 2x)—replace transitions with a deliberate 0.5s silent pause.',
      "Explicitly state cache eviction failure modes upfront before waiting for interviewer follow-ups.",
    ],
    turns: [
      {
        id: "turn-demo-1",
        questionIndex: 0,
        isFollowUp: false,
        question:
          "Walk me through a complex production bottleneck or latency spike you personally diagnosed. How did you isolate the root cause?",
        userAnswer: SAMPLE_SPOKEN_ANSWERS.realistic,
        timestamp: "2026-11-28T14:22:00.000Z",
        evaluation: {
          overallScore: 81,
          wpm: 148,
          durationSeconds: 36,
          latencySeconds: 1.7,
          wordCount: 92,
          fillerHits: [
            { word: "like", count: 3 },
            { word: "um", count: 2 },
            { word: "basically", count: 2 },
            { word: "sort of", count: 1 },
            { word: "you know", count: 1 },
          ],
          totalFillers: 9,
          star: { situation: 88, task: 82, action: 86, result: 94 },
          hasQuantifiedMetrics: true,
          strengths: [
            "Strong end result metrics (1.8s down to 140ms, +18% conversion).",
            "Clear causal connection between N+1 SQL joins, composite indexes, and Redis caching.",
          ],
          improvements: [
            'Cut filler density ("like" 3x, "um" 2x, "basically" 2x) to elevate executive presence.',
            "Lead immediately with scale context before jumping into SQL debugging.",
          ],
          goldStandardRewrite: SAMPLE_SPOKEN_ANSWERS.strong,
          followUpQuestion:
            "Interesting choice on caching—how did you handle cache invalidation and prevent stale reads when underlying records mutated rapidly?",
        },
      },
      {
        id: "turn-demo-2",
        questionIndex: 0,
        isFollowUp: true,
        question:
          "Interesting choice on caching—how did you handle cache invalidation and prevent stale reads when underlying records mutated rapidly?",
        userAnswer:
          "We kept cache keys deterministic per tenant ID and metric window, used a short 60-second TTL for dashboard widgets, and added an explicit Redis delete hook inside the write transaction service whenever a tenant upgraded their plan or changed billing settings.",
        timestamp: "2026-11-28T14:25:00.000Z",
        evaluation: {
          overallScore: 90,
          wpm: 142,
          durationSeconds: 19,
          latencySeconds: 1.4,
          wordCount: 44,
          fillerHits: [],
          totalFillers: 0,
          star: { situation: 86, task: 84, action: 92, result: 88 },
          hasQuantifiedMetrics: true,
          strengths: [
            "Zero filler words detected—sharp, authoritative technical follow-up.",
            "Combined short TTL safety net with explicit write-path invalidation.",
          ],
          improvements: [
            "Briefly mention race conditions (cache stampede / singleflight locking) for top-1% Senior depth.",
          ],
          goldStandardRewrite:
            "I partitioned cache keys by tenant ID and time window using a 60-second safety TTL for eventual consistency, while executing synchronous key invalidation on mutating billing writes—backed by singleflight request coalescing to prevent cache stampedes under burst load.",
        },
      },
    ],
  },
  {
    id: "demo-google-pm",
    config: {
      id: "cfg-demo-2",
      roleTitle: "Product Manager",
      companyStyle: "big-tech",
      roundType: "behavioral",
      difficulty: "standard",
      durationMinutes: 15,
      interviewerVoice: "marcus",
    },
    createdAt: "2026-11-24T10:15:00.000Z",
    completedAt: "2026-11-24T10:28:00.000Z",
    totalDurationSeconds: 780,
    overallScore: 76,
    verdict: "Hire",
    avgWpm: 158,
    avgLatencySeconds: 2.1,
    totalFillers: 8,
    fillerSummary: [
      { word: "actually", count: 4 },
      { word: "like", count: 4 },
    ],
    starAverage: {
      situation: 84,
      task: 79,
      action: 74,
      result: 72,
    },
    topStrengths: [
      "Strong customer empathy and structured prioritization logic.",
      "Crisp stakeholder conflict framing.",
    ],
    priorityFixes: [
      "Slow pace slightly from 158 WPM to ~140 WPM on closing business metrics.",
      "Tie product outcomes to hard retention/revenue lift percentages.",
    ],
    turns: [],
  },
];

export function formatDurationClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function companyStyleLabel(style: CompanyStyle): string {
  switch (style) {
    case "big-tech":
      return "Big Tech / FAANG";
    case "startup":
      return "High-Growth Startup";
    case "enterprise":
      return "FinTech / Enterprise";
    default:
      return "General Behavioral";
  }
}

export function roundTypeLabel(round: RoundType): string {
  switch (round) {
    case "behavioral":
      return "Behavioral (STAR)";
    case "technical":
      return "Technical Deep Dive";
    case "system-design":
      return "System Design";
    case "executive":
      return "Product & Executive";
  }
}
