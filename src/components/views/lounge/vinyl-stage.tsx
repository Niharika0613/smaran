"use client";

import { motion } from "framer-motion";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  ThumbsDown,
  Disc3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { RankedTrack } from "@/lib/types/smaran";

const MOODS = [
  "All",
  "Serene",
  "Joyful",
  "Evening Calm",
  "Devotional",
  "Nostalgic",
] as const;
type MoodOption = (typeof MOODS)[number];

interface VinylStageProps {
  track: RankedTrack | null;
  isPlaying: boolean;
  onPlay: () => void;
  onPause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReplay: () => void;
  onSkip: () => void;
  mood: string | null;
  onMoodSelect: (mood: string | null) => void;
}

export function VinylStage({
  track,
  isPlaying,
  onPlay,
  onPause,
  onPrev,
  onNext,
  onReplay,
  onSkip,
  mood,
  onMoodSelect,
}: VinylStageProps) {
  const isMoodActive = (m: MoodOption) =>
    m === "All" ? mood == null : mood === m;

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: "easeOut" }}
      className="glass rounded-2xl p-5 sm:p-6 lg:p-8 flex flex-col items-center gap-7 lg:gap-8 self-stretch"
      aria-label="Turntable stage"
    >
      {/* ── Turntable ─────────────────────────────────────────────── */}
      <div className="flex flex-col items-center gap-3 w-full">
        <span className="eyebrow">Now playing</span>

        {/* Turntable unit — clean lacquered plinth + record + tonearm */}
        <div className="relative float-slow" aria-hidden={false}>
          {/* Plinth — the lacquered base (paper, restrained) */}
          <div
            className="relative rounded-[2.25rem] border p-4 sm:p-6"
            style={{
              background:
                "radial-gradient(120% 95% at 50% 8%, color-mix(in oklch, var(--bordeaux) 6%, var(--card)), var(--card) 70%)",
              borderColor:
                "color-mix(in oklch, var(--bordeaux) 22%, var(--border))",
              boxShadow:
                "0 30px 60px -28px rgba(0,0,0,0.32), 0 2px 6px -2px rgba(0,0,0,0.08), inset 0 1px 0 color-mix(in oklch, var(--bordeaux) 8%, transparent)",
            }}
          >
            {/* inner platter ring — subtle */}
            <div
              aria-hidden
              className="absolute inset-3 sm:inset-4 rounded-full pointer-events-none"
              style={{
                border: "1px solid color-mix(in oklch, var(--bordeaux) 12%, transparent)",
              }}
            />

            {/* Record + slipmat */}
            <div className="relative mx-auto w-72 h-72 md:w-96 md:h-96">
              {/* slipmat — warm felt, restrained */}
              <div
                aria-hidden
                className="absolute inset-0 rounded-full"
                style={{
                  background:
                    "radial-gradient(circle at 50% 40%, color-mix(in oklch, var(--ink) 10%, transparent), color-mix(in oklch, var(--ink) 22%, transparent) 72%, transparent)",
                  boxShadow: "inset 0 0 32px rgba(0,0,0,0.4)",
                }}
              />

              {/* Vinyl record — scales gently on play */}
              <motion.div
                animate={isPlaying ? { scale: 1.015 } : { scale: 1 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="relative w-full h-full rounded-full vinyl-record"
                style={
                  { ["--vinyl-duration" as string]: "3.6s" } as React.CSSProperties
                }
              >
                {/* spinning grooves + sheen layer */}
                <div
                  className={cn(
                    "absolute inset-0 rounded-full vinyl-grooves",
                    isPlaying ? "vinyl-spin" : "vinyl-spin paused"
                  )}
                />
                <div
                  className={cn(
                    "absolute inset-0 rounded-full vinyl-sheen",
                    isPlaying ? "vinyl-spin" : "vinyl-spin paused"
                  )}
                />

                {/* center spindle */}
                <div
                  aria-hidden
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 size-1.5 rounded-full bg-black/85 ring-1 ring-white/25 z-20"
                />

                {/* Center label — bordeaux, track title + artist (readable, static) */}
                <div className="absolute inset-[28%] rounded-full vinyl-label flex flex-col items-center justify-center text-center p-2 md:p-4 select-none z-10">
                  <Disc3
                    className="size-3.5 md:size-4 text-primary-foreground/55 mb-1"
                    aria-hidden
                  />
                  <span className="font-display text-xs md:text-base font-semibold text-primary-foreground leading-tight line-clamp-3">
                    {track?.title ?? "Choose a track"}
                  </span>
                  {track?.artist && (
                    <span className="text-[9px] md:text-[11px] text-primary-foreground/85 mt-0.5 line-clamp-2">
                      {track.artist}
                    </span>
                  )}
                  {track && (
                    <span className="text-[8px] md:text-[10px] text-primary-foreground/65 mt-0.5 nums">
                      {track.tempo} BPM
                    </span>
                  )}
                </div>
              </motion.div>
            </div>

            {/* Tonearm — charcoal arm + bordeaux pivot, drops when playing */}
            <div
              aria-hidden
              className={cn(
                "tonearm absolute right-3 sm:right-5 top-3 sm:top-5 z-30 pointer-events-none",
                isPlaying ? "dropped" : "raised"
              )}
            >
              {/* counterweight — behind the pivot */}
              <div
                className="absolute -top-2 -right-2.5 size-4 sm:size-5 rounded-full shadow-lg ring-1 ring-black/40"
                style={{
                  background:
                    "radial-gradient(circle at 35% 30%, color-mix(in oklch, var(--ink) 78%, white 22%), var(--ink))",
                }}
              />
              {/* pivot base — bordeaux knob */}
              <div
                className="absolute -top-0.5 -right-0.5 size-3 sm:size-3.5 rounded-full shadow-lg ring-1 ring-black/40"
                style={{
                  background:
                    "radial-gradient(circle at 35% 30%, color-mix(in oklch, var(--bordeaux) 82%, white 18%), var(--bordeaux))",
                }}
              />
              {/* arm — anodized charcoal bar */}
              <div
                className="w-1 sm:w-1.5 h-24 sm:h-32 md:h-40 rounded-full origin-top shadow-md"
                style={{
                  background:
                    "linear-gradient(180deg, color-mix(in oklch, var(--ink) 92%, white 8%), var(--ink) 60%, color-mix(in oklch, var(--ink) 72%, transparent))",
                }}
              />
              {/* headshell / cartridge */}
              <div
                className="absolute bottom-0.5 left-0 size-2.5 sm:size-3 rounded-sm shadow-lg ring-1 ring-black/40 -rotate-12"
                style={{
                  background:
                    "linear-gradient(135deg, color-mix(in oklch, var(--ink) 80%, white 20%), var(--ink))",
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Now playing text + equalizer ─────────────────────────── */}
      <div className="text-center flex flex-col items-center gap-2 max-w-md">
        <h2 className="font-display text-2xl md:text-3xl font-semibold leading-tight line-clamp-2 grad-text">
          {track?.title ?? "Tonight&rsquo;s selection awaits"}
        </h2>
        {track ? (
          <p className="text-sm text-muted-foreground">
            <span className="text-foreground/80">{track.artist}</span>
            <span className="mx-1.5 text-border">&middot;</span>
            <span className="nums">{track.year}</span>
            {track.raga ? (
              <>
                <span className="mx-1.5 text-border">&middot;</span>
                <span className="italic">{track.raga}</span>
              </>
            ) : null}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Tap a song below to begin a session
          </p>
        )}

        {/* Equalizer bars — frozen + dimmed when not playing */}
        <div
          className="flex items-end gap-1 h-6 mt-1"
          role="img"
          aria-label={isPlaying ? "Music playing" : "Paused"}
        >
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="eq-bar w-1 md:w-1.5 h-full"
              style={{
                animationDelay: `${i * 0.12}s`,
                animationDuration: `${0.7 + (i % 4) * 0.16}s`,
                animationPlayState: isPlaying ? "running" : "paused",
                opacity: isPlaying ? 1 : 0.3,
                transform: isPlaying ? undefined : "scaleY(0.22)",
              }}
            />
          ))}
        </div>
      </div>

      {/* ── One-tap controls (all >=44px) ──────────────────────────── */}
      <div
        className="flex items-center gap-2 sm:gap-3"
        role="group"
        aria-label="Playback controls"
      >
        <Button
          variant="ghost"
          size="icon"
          className="size-11 text-muted-foreground hover:text-primary hover:bg-accent/40"
          aria-label="Previous track"
          onClick={onPrev}
        >
          <SkipBack className="size-5" aria-hidden />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="size-11 text-muted-foreground hover:text-primary hover:bg-accent/40"
          aria-label="Replay this track"
          onClick={onReplay}
        >
          <RotateCcw className="size-5" aria-hidden />
        </Button>

        {/* primary play / pause — deep bordeaux */}
        <Button
          variant="default"
          size="icon"
          className="size-16 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_14px_36px_-10px_color-mix(in_oklch,var(--bordeaux)_55%,transparent)] ring-1 ring-primary/30 transition-transform active:scale-95"
          aria-label={isPlaying ? "Pause session" : "Begin session"}
          aria-pressed={isPlaying}
          onClick={isPlaying ? onPause : onPlay}
          disabled={!track}
        >
          {isPlaying ? (
            <Pause className="size-7" aria-hidden />
          ) : (
            <Play className="size-7 translate-x-0.5" aria-hidden />
          )}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="size-11 text-muted-foreground hover:text-primary hover:bg-accent/40"
          aria-label="Skip — not this one"
          onClick={onSkip}
        >
          <ThumbsDown className="size-5" aria-hidden />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="size-11 text-muted-foreground hover:text-primary hover:bg-accent/40"
          aria-label="Next track"
          onClick={onNext}
        >
          <SkipForward className="size-5" aria-hidden />
        </Button>
      </div>

      {/* ── Mood pills — understated, no rainbow swatches ─────────── */}
      <div
        className="flex flex-wrap gap-2 justify-center"
        role="group"
        aria-label="Mood filter"
      >
        {MOODS.map((m) => {
          const active = isMoodActive(m);
          return (
            <button
              key={m}
              type="button"
              onClick={() => onMoodSelect(m === "All" ? null : m)}
              aria-pressed={active}
              className={cn(
                "mood-pill inline-flex items-center rounded-full px-3.5 py-2 text-sm border bg-secondary/50 text-secondary-foreground min-h-9",
                "border-border/60 hover:border-primary/40",
                active && "active"
              )}
            >
              {m}
            </button>
          );
        })}
      </div>
    </motion.section>
  );
}
