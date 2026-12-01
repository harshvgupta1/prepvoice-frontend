"use client";

import { useEffect, useRef } from "react";

export type VoiceOrbMode = "idle" | "ai-speaking" | "user-listening" | "analyzing";

interface VoiceOrbCanvasProps {
  mode: VoiceOrbMode;
  audioLevel?: number; // 0 to 1
  size?: number;
  className?: string;
}

export function VoiceOrbCanvas({
  mode,
  audioLevel = 0,
  size = 260,
  className = "",
}: VoiceOrbCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<VoiceOrbMode>(mode);
  const levelRef = useRef<number>(audioLevel);
  const smoothedLevelRef = useRef<number>(0.1);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    levelRef.current = audioLevel;
  }, [audioLevel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId = 0;
    let t = 0;

    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const draw = () => {
      t += modeRef.current === "analyzing" ? 0.055 : 0.03;
      const targetLevel =
        modeRef.current === "ai-speaking"
          ? Math.max(0.28, Math.abs(Math.sin(t * 2.7)) * 0.65 + Math.abs(Math.cos(t * 4.1)) * 0.25)
          : modeRef.current === "user-listening"
          ? Math.max(0.14, levelRef.current)
          : modeRef.current === "analyzing"
          ? 0.45
          : 0.08;

      smoothedLevelRef.current += (targetLevel - smoothedLevelRef.current) * 0.14;
      const amp = smoothedLevelRef.current;

      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;
      const baseRadius = size * 0.26;

      // Color palette per mode
      let primary = "56, 189, 248"; // Cyan
      let secondary = "99, 102, 241"; // Indigo
      if (modeRef.current === "user-listening") {
        primary = "16, 185, 129"; // Emerald
        secondary = "6, 182, 212"; // Teal/Cyan
      } else if (modeRef.current === "analyzing") {
        primary = "168, 85, 247"; // Purple
        secondary = "236, 72, 153"; // Pink
      } else if (modeRef.current === "idle") {
        primary = "99, 102, 241";
        secondary = "56, 189, 248";
      }

      // Soft Outer Ambient Halo
      const halo = ctx.createRadialGradient(cx, cy, baseRadius * 0.3, cx, cy, size * 0.48);
      halo.addColorStop(0, `rgba(${primary}, ${0.26 + amp * 0.22})`);
      halo.addColorStop(0.55, `rgba(${secondary}, ${0.12 + amp * 0.1})`);
      halo.addColorStop(1, "rgba(7, 8, 13, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
      ctx.fill();

      // 3 Layered Harmonic Fluid Rings
      const rings = [
        { speed: 1.0, freq: 5, phase: 0, alpha: 0.85, color: primary, width: 2.2 },
        { speed: -1.4, freq: 7, phase: 2.1, alpha: 0.55, color: secondary, width: 1.8 },
        { speed: 0.8, freq: 4, phase: 4.2, alpha: 0.35, color: primary, width: 1.3 },
      ];

      for (const ring of rings) {
        ctx.beginPath();
        const points = 96;
        for (let i = 0; i <= points; i++) {
          const angle = (i / points) * Math.PI * 2;
          const wave =
            Math.sin(angle * ring.freq + t * ring.speed + ring.phase) *
              (4 + amp * (size * 0.085)) +
            Math.cos(angle * (ring.freq - 2) - t * ring.speed * 1.3) *
              (2 + amp * (size * 0.04));
          const r = baseRadius + wave;
          const x = cx + Math.cos(angle) * r;
          const y = cy + Math.sin(angle) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = `rgba(${ring.color}, ${ring.alpha})`;
        ctx.lineWidth = ring.width;
        ctx.stroke();
      }

      // Inner Glowing Core Sphere
      const coreGrad = ctx.createRadialGradient(
        cx - baseRadius * 0.2,
        cy - baseRadius * 0.2,
        2,
        cx,
        cy,
        baseRadius * (0.72 + amp * 0.18)
      );
      coreGrad.addColorStop(0, `rgba(255, 255, 255, ${0.42 + amp * 0.25})`);
      coreGrad.addColorStop(0.4, `rgba(${primary}, ${0.55 + amp * 0.25})`);
      coreGrad.addColorStop(1, `rgba(${secondary}, 0.12)`);

      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * (0.72 + amp * 0.14), 0, Math.PI * 2);
      ctx.fillStyle = coreGrad;
      ctx.fill();

      // Radial Frequency Equalizer Bars around perimeter
      const barCount = 48;
      const barInner = baseRadius * 1.32;
      for (let i = 0; i < barCount; i++) {
        const angle = (i / barCount) * Math.PI * 2 - Math.PI / 2;
        const barOsc =
          Math.abs(Math.sin(i * 0.55 + t * 2.2)) * 0.6 +
          Math.abs(Math.cos(i * 0.35 - t * 1.7)) * 0.4;
        const barLen = 3 + barOsc * amp * (size * 0.11);

        const x1 = cx + Math.cos(angle) * barInner;
        const y1 = cy + Math.sin(angle) * barInner;
        const x2 = cx + Math.cos(angle) * (barInner + barLen);
        const y2 = cy + Math.sin(angle) * (barInner + barLen);

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = `rgba(${i % 2 === 0 ? primary : secondary}, ${0.28 + amp * 0.55})`;
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      animationId = requestAnimationFrame(draw);
    };

    animationId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animationId);
  }, [size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`block select-none ${className}`}
      aria-label="Live acoustic voice visualizer"
    />
  );
}
