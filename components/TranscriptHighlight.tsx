"use client";

import { FILLER_PHRASES } from "@/lib/starAnalyzer";

interface TranscriptHighlightProps {
  text: string;
  className?: string;
}

export function TranscriptHighlight({ text, className = "" }: TranscriptHighlightProps) {
  if (!text) return null;

  // Sort longer phrases first so "sort of" matches before single tokens
  const sorted = [...FILLER_PHRASES].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(
    `(\\b(?:${sorted.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b)`,
    "gi"
  );

  const parts = text.split(pattern);

  return (
    <p className={`leading-relaxed ${className}`}>
      {parts.map((part, idx) => {
        const isFiller = sorted.some((w) => w.toLowerCase() === part.toLowerCase());
        if (isFiller) {
          return (
            <span
              key={idx}
              title="Filler word flagged by acoustic monitor"
              className="mx-0.5 inline-flex items-center rounded-md border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-bold text-amber-300"
            >
              {part}
            </span>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </p>
  );
}
