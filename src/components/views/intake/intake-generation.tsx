"use client";

import * as React from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Headphones, Info, Loader2, Sparkles, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { VinylDisc, Equalizer } from "./intake-vinyl";
import type { PlaylistResponse } from "./intake-types";
import type { RankedTrack } from "@/lib/types/smaran";

// ─────────────────────────────────────────────────────────────────────────────
// IntakeGeneration — two phases:
//   1) "generating": the musical moment — spinning vinyl + assembling copy +
//      staggered eq bars. A ~3500ms pause before the playlist reveal.
//   2) "playlist": ranked tracks fade/slide in one-by-one, each with a
//      preferenceScore badge + rationale tooltip. Two hand-off CTAs.
// ─────────────────────────────────────────────────────────────────────────────
type Phase = "generating" | "playlist";

interface IntakeGenerationProps {
  phase: Phase;
  patientName: string;
  playlist: PlaylistResponse | null;
  loadingPlaylist: boolean;
  error: string | null;
  onRetry: () => void;
  onHandToPatient: () => void;
  onOpenConsole: () => void;
}

export function IntakeGeneration({
  phase,
  patientName,
  playlist,
  loadingPlaylist,
  error,
  onRetry,
  onHandToPatient,
  onOpenConsole,
}: IntakeGenerationProps) {
  const reduce = useReducedMotion();

  return (
    <AnimatePresence mode="wait">
      {phase === "generating" ? (
        <GeneratingScene
          key="generating"
          name={patientName}
          reduce={reduce}
        />
      ) : (
        <PlaylistReveal
          key="playlist"
          name={patientName}
          playlist={playlist}
          loading={loadingPlaylist}
          error={error}
          onRetry={onRetry}
          onHandToPatient={onHandToPatient}
          onOpenConsole={onOpenConsole}
          reduce={reduce}
        />
      )}
    </AnimatePresence>
  );
}

// ── Generating scene ────────────────────────────────────────────────────────
function GeneratingScene({
  name,
  reduce,
}: {
  name: string;
  reduce: boolean | null;
}) {
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reduce ? {} : { opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center justify-center gap-8 py-16 text-center"
      role="status"
      aria-live="polite"
      aria-label={`Assembling ${name}'s evening playlist`}
    >
      <div className="relative">
        {/* ambient halo */}
        <div
          className="absolute inset-0 -z-10 rounded-full ember-glow scale-150"
          aria-hidden="true"
        />
        <motion.div
          initial={reduce ? false : { scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <VinylDisc size={220} spinning duration="3.4s" />
        </motion.div>
      </div>

      <motion.div
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
        className="flex flex-col items-center gap-3"
      >
        <p className="font-display text-2xl md:text-3xl font-semibold text-foreground">
          Assembling {name ? `${name}'s` : "their"} evening…
        </p>
        <Equalizer active bars={5} />
        <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
          Era-filtering the catalog, seeding with the songs they chose,
          iso-ordering from agitation tempo toward resting pulse.
        </p>
      </motion.div>
    </motion.div>
  );
}

// ── Playlist reveal ──────────────────────────────────────────────────────────
function PlaylistReveal({
  name,
  playlist,
  loading,
  error,
  onRetry,
  onHandToPatient,
  onOpenConsole,
  reduce,
}: {
  name: string;
  playlist: PlaylistResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onHandToPatient: () => void;
  onOpenConsole: () => void;
  reduce: boolean | null;
}) {
  const tracks = playlist?.tracks ?? [];

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reduce ? {} : { opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col gap-7"
    >
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col items-center text-center gap-3"
      >
        <div className="flex items-center gap-2 text-[var(--ember)]">
          <Sparkles className="size-4" aria-hidden="true" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em]">
            Playlist ready
          </span>
        </div>
        <h2 className="font-display text-3xl md:text-4xl font-semibold text-foreground">
          {name ? `${name}'s` : "Their"} evening, composed
        </h2>
        {playlist && (
          <p className="text-sm text-muted-foreground">
            {tracks.length} tracks · era {playlist.era.start}–{playlist.era.end}{" "}
            · target {playlist.targetBpm} BPM
          </p>
        )}
        <p className="text-xs text-muted-foreground max-w-xl leading-relaxed">
          Generated by the explainable care-engine — era-filtered,
          preference-seeded, iso-ordered.
        </p>
      </motion.div>

      {loading && (
        <div className="flex flex-col gap-2 max-w-2xl w-full mx-auto">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      )}

      {error && !loading && (
        <div
          role="alert"
          className="max-w-md mx-auto flex flex-col items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center"
        >
          <p className="text-sm text-destructive">{error}</p>
          <Button
            type="button"
            variant="outline"
            onClick={onRetry}
            className="min-h-11"
          >
            <Loader2 className="size-4" /> Retry fetch
          </Button>
        </div>
      )}

      {!loading && !error && tracks.length > 0 && (
        <ScrollArea className="max-h-[34rem] w-full">
          <ol
            className="mx-auto flex max-w-2xl w-full flex-col gap-2.5 pr-2"
            aria-label="Ranked evening playlist"
          >
            {tracks.map((t, i) => (
              <RankedTrackRow
                key={t.id}
                index={i}
                track={t}
                reduce={reduce}
              />
            ))}
          </ol>
        </ScrollArea>
      )}

      {!loading && !error && tracks.length === 0 && (
        <p className="text-sm text-muted-foreground text-center">
          No tracks returned. You can still hand off — the lounge will retry.
        </p>
      )}

      {/* Hand-off CTAs */}
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2"
      >
        <Button
          type="button"
          size="lg"
          onClick={onHandToPatient}
          className="min-h-12 px-7 w-full sm:w-auto"
        >
          <Headphones className="size-4" />
          Hand off to patient
        </Button>
        <Button
          type="button"
          size="lg"
          variant="outline"
          onClick={onOpenConsole}
          className="min-h-12 px-7 w-full sm:w-auto"
        >
          <Stethoscope className="size-4" />
          Open in Care Console
        </Button>
      </motion.div>
    </motion.div>
  );
}

function RankedTrackRow({
  index,
  track,
  reduce,
}: {
  index: number;
  track: RankedTrack;
  reduce: boolean | null;
}) {
  const scorePct = Math.round((track.preferenceScore ?? 0) * 100);
  return (
    <motion.li
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        delay: reduce ? 0 : Math.min(index * 0.07, 0.9),
        ease: [0.22, 1, 0.36, 1] as const,
      }}
      className="flex items-center gap-3 rounded-lg border border-border bg-card p-3.5"
    >
      <span
        className="font-display text-xl font-semibold text-muted-foreground w-7 text-center shrink-0"
        aria-hidden="true"
      >
        {index + 1}
      </span>
      <div className="flex flex-1 min-w-0 flex-col gap-0.5">
        <span className="font-display text-base font-semibold text-foreground truncate">
          {track.title}
        </span>
        <span className="text-xs text-muted-foreground truncate">
          {track.artist}
        </span>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
          <span>{track.year}</span>
          <span aria-hidden="true">·</span>
          <span>{track.tempo} BPM</span>
          <span aria-hidden="true">·</span>
          <span className="text-[var(--ember)]/90">{track.moodTag}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              aria-label={`Why this track? ${track.rationale}`}
            >
              <Badge
                variant="secondary"
                className="cursor-help tabular-nums"
              >
                {scorePct}%
              </Badge>
              <Info className="size-3.5 text-muted-foreground" aria-hidden="true" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="left" className="max-w-xs text-left">
            <span className="leading-relaxed">{track.rationale}</span>
          </TooltipContent>
        </Tooltip>
      </div>
    </motion.li>
  );
}
