"use client";

import { motion } from "framer-motion";
import { Play, Waves } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

interface IsoPanelProps {
  currentBpm: number;
  targetBpm: number;
  progress: number; // 0..1
  startBpm: number;
  isPlaying: boolean;
  onBegin: () => void;
}

// Live mood-orb color from the deceleration state, per the Paper & Bordeaux
// spec: agitated / high BPM above target -> coral; calming -> bordeaux;
// near target -> sage. Idle (not playing) reads as sage (resting baseline).
function orbState(
  currentBpm: number,
  targetBpm: number,
  isPlaying: boolean
): { color: string; label: string } {
  if (!isPlaying || currentBpm === 0) {
    return { color: "var(--sage)", label: "Resting" };
  }
  const diff = currentBpm - targetBpm;
  if (diff > 8) return { color: "var(--coral)", label: "Agitated" };
  if (diff > 2) return { color: "var(--bordeaux)", label: "Calming" };
  return { color: "var(--sage)", label: "Settled" };
}

export function IsoPanel({
  currentBpm,
  targetBpm,
  progress,
  startBpm,
  isPlaying,
  onBegin,
}: IsoPanelProps) {
  const orb = orbState(currentBpm, targetBpm, isPlaying);
  const pct = Math.round(progress * 100);

  // --- Inline SVG deceleration curve (startBpm -> targetBpm over 18 min) ---
  const W = 300;
  const H = 110;
  const P = 18;
  const innerW = W - 2 * P;
  const innerH = H - 2 * P;
  const totalSec = 18 * 60;

  const maxBpm = Math.max(startBpm, currentBpm, targetBpm) + 4;
  const minBpm = Math.max(30, Math.min(targetBpm, currentBpm || targetBpm) - 4);
  const span = Math.max(1, maxBpm - minBpm);

  const xFor = (t: number) => P + (t / totalSec) * innerW;
  const yFor = (bpm: number) => P + (1 - (bpm - minBpm) / span) * innerH;

  const startY = yFor(startBpm);
  const targetY = yFor(targetBpm);
  const cx1 = xFor(totalSec * 0.33);
  const cx2 = xFor(totalSec * 0.66);
  const path = `M ${xFor(0)},${startY} C ${cx1},${startY} ${cx2},${targetY} ${xFor(totalSec)},${targetY}`;
  const areaPath = `${path} L ${xFor(totalSec)},${H - P} L ${xFor(0)},${H - P} Z`;

  // current head along the cubic bezier
  const t = Math.max(0, Math.min(1, progress));
  const curX = xFor(t * totalSec);
  const oneMinusT = 1 - t;
  const curY =
    startY * oneMinusT ** 3 +
    3 * startY * oneMinusT ** 2 * t +
    3 * targetY * oneMinusT * t ** 2 +
    targetY * t ** 3;

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.16, ease: "easeOut" }}
      className="glass rounded-2xl p-5 sm:p-6 flex flex-col gap-4"
      aria-label="Iso-principle deceleration panel"
    >
      <header className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Waves className="size-3.5 text-primary" aria-hidden />
          <span className="eyebrow">Iso-principle</span>
        </div>

        <div className="flex items-start justify-between gap-4">
          {/* Mood orb + state label */}
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="mood-orb size-12 sm:size-14 shrink-0"
              style={
                { ["--orb-c" as string]: orb.color } as React.CSSProperties
              }
              role="img"
              aria-label={`Current state: ${orb.label}`}
            />
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-semibold leading-tight text-foreground">
                Acoustic Deceleration
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                <span className="text-foreground/90 font-medium">
                  {orb.label}
                </span>
                {" \u00b7 "}
                <span>drug-free entrainment</span>
              </p>
            </div>
          </div>

          {/* Big live BPM — ink, readable, tabular */}
          <div className="text-right shrink-0">
            <div
              className="font-display text-4xl sm:text-5xl font-semibold leading-none nums text-foreground"
              aria-live="polite"
            >
              {Math.round(currentBpm)}
              <span className="text-xs sm:text-sm text-muted-foreground ml-1 font-sans tracking-wide">
                BPM
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground mt-1 nums">
              target {targetBpm} BPM
            </p>
          </div>
        </div>
      </header>

      <Progress
        value={pct}
        className="h-1.5"
        aria-label={`Session progress, ${pct} percent`}
      />

      {/* Inline deceleration curve — bordeaux stroke, subtle */}
      <div className="relative rounded-xl overflow-hidden">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto"
          role="img"
          aria-label={`Heart-rate deceleration curve from ${Math.round(
            startBpm
          )} to ${targetBpm} beats per minute over an 18 minute session`}
        >
          <defs>
            <linearGradient id="iso-area" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="var(--bordeaux)"
                stopOpacity="0.16"
              />
              <stop
                offset="100%"
                stopColor="var(--bordeaux)"
                stopOpacity="0"
              />
            </linearGradient>
          </defs>

          {/* gridlines — neutral */}
          <line
            x1={P}
            y1={yFor(maxBpm - 4)}
            x2={W - P}
            y2={yFor(maxBpm - 4)}
            stroke="var(--foreground)"
            strokeOpacity="0.08"
            strokeDasharray="2 4"
          />
          <line
            x1={P}
            y1={yFor(minBpm + 4)}
            x2={W - P}
            y2={yFor(minBpm + 4)}
            stroke="var(--foreground)"
            strokeOpacity="0.08"
            strokeDasharray="2 4"
          />
          {/* target line — sage hairline (the calm goal) */}
          <line
            x1={P}
            y1={targetY}
            x2={W - P}
            y2={targetY}
            stroke="var(--sage)"
            strokeOpacity="0.4"
            strokeDasharray="3 3"
          />

          {/* filled area under the curve */}
          <path d={areaPath} fill="url(#iso-area)" />

          {/* curve — bordeaux */}
          <path
            d={path}
            fill="none"
            stroke="var(--bordeaux)"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.9"
          />

          {/* start node */}
          <circle
            cx={xFor(0)}
            cy={startY}
            r="3"
            fill="var(--muted-foreground)"
          />
          {/* target node — sage */}
          <circle cx={xFor(totalSec)} cy={targetY} r="3.5" fill="var(--sage)" />
          {/* current head — live orb color */}
          <circle
            cx={curX}
            cy={curY}
            r="5"
            fill={orb.color}
            className={isPlaying ? "live-pulse" : ""}
          />

          {/* axis labels */}
          <text
            x={P}
            y={H - 4}
            className="fill-muted-foreground"
            fontSize="9"
          >
            0 min
          </text>
          <text
            x={W - P - 30}
            y={H - 4}
            className="fill-muted-foreground"
            fontSize="9"
          >
            18 min
          </text>
        </svg>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        Matching your tempo, then easing you to{" "}
        <span className="text-foreground font-medium nums">{targetBpm} BPM</span>{" "}
        &mdash; drug-free.
      </p>

      <Button
        onClick={onBegin}
        disabled={isPlaying}
        className="bg-primary text-primary-foreground hover:bg-primary/90 min-h-11 shadow-[0_10px_30px_-8px_color-mix(in_oklch,var(--bordeaux)_45%,transparent)]"
        aria-label="Begin Evening Calm Session"
      >
        <Play className="size-4" aria-hidden />
        {isPlaying ? "Session Active" : "Begin Evening Calm Session"}
      </Button>
    </motion.section>
  );
}
