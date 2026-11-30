"use client";

import * as React from "react";
import { Disc3 } from "lucide-react";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// VinylDisc — CSS-composed spinning record (uses .vinyl-* globals.css classes).
// Reused from the landing aesthetic; self-contained so the intake wizard can
// drop it into the generation animation without depending on landing-view.
// ─────────────────────────────────────────────────────────────────────────────
export function VinylDisc({
  size = 220,
  spinning = true,
  duration = "3.6s",
  label = "स्मरण",
  className,
}: {
  size?: number;
  spinning?: boolean;
  duration?: string;
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cn("relative shrink-0 select-none", className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {/* outer plinth ring */}
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, color-mix(in oklch, var(--walnut) 30%, transparent) 0 70%, transparent 71%)",
        }}
      />
      {/* spinning record */}
      <div
        className={cn(
          "vinyl-record vinyl-spin absolute inset-[6%]",
          !spinning && "paused"
        )}
        style={{ ["--vinyl-duration" as string]: duration }}
      />
      <div className="vinyl-grooves absolute inset-[6%]" />
      <div className="vinyl-sheen absolute inset-[6%]" />
      {/* center label */}
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full flex flex-col items-center justify-center text-center"
        style={{
          width: size * 0.28,
          height: size * 0.28,
          background:
            "radial-gradient(circle at 50% 40%, color-mix(in oklch, var(--ember) 85%, white 5%), color-mix(in oklch, var(--walnut) 75%, black 10%))",
          boxShadow:
            "0 0 0 2px color-mix(in oklch, var(--gold) 50%, transparent), inset 0 0 8px rgba(0,0,0,0.4)",
          color: "var(--cream)",
        }}
      >
        <Disc3 className="size-4 opacity-90" />
        <span className="font-deva text-[11px] leading-none mt-0.5 deva-glow">
          {label}
        </span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Equalizer — staggered .eq-bar bars used in the generation animation.
// ─────────────────────────────────────────────────────────────────────────────
export function Equalizer({
  active = true,
  bars = 5,
  className,
  barClassName,
}: {
  active?: boolean;
  bars?: number;
  className?: string;
  barClassName?: string;
}) {
  const baseDelay = 110; // ms between bars
  const delays = Array.from({ length: bars }, (_, i) => `${i * baseDelay}ms`);
  return (
    <div
      className={cn("flex items-end gap-1.5 h-8", className)}
      role="img"
      aria-label={active ? "Assembling playlist" : "Idle"}
    >
      {delays.map((d, i) => (
        <span
          key={i}
          className={cn(
            "eq-bar w-1.5 rounded-full",
            active ? "bg-[var(--ember)]" : "bg-muted-foreground/30",
            barClassName
          )}
          style={{
            height: "100%",
            transformOrigin: "bottom",
            animationDelay: d,
            animationPlayState: active ? "running" : "paused",
            transform: active ? undefined : "scaleY(0.3)",
          }}
        />
      ))}
    </div>
  );
}
