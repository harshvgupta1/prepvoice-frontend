"use client";

interface RadialScoreGaugeProps {
  score: number;
  label?: string;
  size?: number;
}

export function RadialScoreGauge({
  score,
  label = "Readiness",
  size = 136,
}: RadialScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const r = 42;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - clamped / 100);

  const colorClass =
    clamped >= 85
      ? "text-emerald-400"
      : clamped >= 70
      ? "text-sky-400"
      : clamped >= 55
      ? "text-amber-400"
      : "text-rose-400";

  const glowColor =
    clamped >= 85
      ? "rgba(16, 185, 129, 0.25)"
      : clamped >= 70
      ? "rgba(56, 189, 248, 0.25)"
      : "rgba(245, 158, 11, 0.25)";

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r={r}
          className="stroke-white/10 fill-none"
          strokeWidth="8"
        />
        <circle
          cx="50"
          cy="50"
          r={r}
          className={`fill-none stroke-current transition-all duration-700 ${colorClass}`}
          style={{ filter: `drop-shadow(0 0 6px ${glowColor})` }}
          strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-none">
          {clamped}%
        </span>
        <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mt-1">
          {label}
        </span>
      </div>
    </div>
  );
}
