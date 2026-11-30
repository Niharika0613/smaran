"use client";

import { motion } from "framer-motion";
import { Info, ListMusic } from "lucide-react";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { RankedTrack } from "@/lib/types/smaran";

interface TrackListProps {
  tracks: RankedTrack[];
  activeTrackId: string | null;
  onSelect: (track: RankedTrack) => void;
  era?: { start: number; end: number };
}

// Preference score badge — sage for a positive fit (>=0), bordeaux for a
// negative one (<0). Per the spec: bg-[var(--sage)] / bg-[var(--bordeaux)]
// text-white. No emerald/rose.
function ScoreBadge({ score }: { score: number }) {
  const label = score >= 0 ? `+${score.toFixed(1)}` : score.toFixed(1);
  return (
    <Badge
      variant="default"
      className={cn(
        "nums shrink-0 text-white border-transparent tabular-nums",
        score >= 0 ? "bg-[var(--sage)]" : "bg-[var(--bordeaux)]"
      )}
      aria-label={`Preference score ${label}`}
    >
      {label}
    </Badge>
  );
}

export function TrackList({
  tracks,
  activeTrackId,
  onSelect,
  era,
}: TrackListProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.22, ease: "easeOut" }}
      className="glass rounded-2xl p-4 sm:p-6 flex flex-col gap-4"
      aria-label="Ranked track list"
    >
      <header className="flex items-end justify-between gap-3 flex-wrap">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <ListMusic className="size-4 text-primary" aria-hidden />
            <span className="eyebrow">Curated for tonight</span>
          </div>
          <h2 className="font-display text-xl md:text-2xl font-semibold leading-tight text-foreground">
            Tonight&rsquo;s Selection
          </h2>
          {era && (
            <p className="text-xs text-muted-foreground">
              From the era of{" "}
              <span className="nums text-foreground/80 font-medium">
                {era.start}
              </span>
              <span className="mx-1">&ndash;</span>
              <span className="nums text-foreground/80 font-medium">
                {era.end}
              </span>
              <span className="mx-1">&middot;</span>ranked for this listener
            </p>
          )}
        </div>
        <span className="text-xs text-muted-foreground">
          <span className="nums text-foreground font-medium">
            {tracks.length}
          </span>{" "}
          track{tracks.length === 1 ? "" : "s"}
        </span>
      </header>

      <div className="max-h-80 overflow-y-auto scroll-warm pr-1">
        {tracks.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-12">
            No tracks match this mood tonight. Pick another mood above.
          </p>
        ) : (
          <ol className="flex flex-col gap-1">
            {tracks.map((track, i) => {
              const isActive = track.id === activeTrackId;
              return (
                <li key={track.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelect(track)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelect(track);
                      }
                    }}
                    aria-pressed={isActive}
                    aria-label={`Play ${track.title} by ${track.artist}, ${track.year}, ${track.tempo} beats per minute, preference score ${track.preferenceScore.toFixed(
                      1
                    )}`}
                    className={cn(
                      "group w-full text-left flex items-center gap-3 p-3 rounded-xl border border-transparent transition-colors cursor-pointer min-h-14",
                      "hover:bg-accent/30 hover:border-border/40",
                      isActive && "bg-accent/50 border-border/40"
                    )}
                    style={
                      isActive
                        ? {
                            boxShadow:
                              "inset 2px 0 0 0 var(--bordeaux), 0 8px 24px -16px color-mix(in oklch, var(--bordeaux) 45%, transparent)",
                          }
                        : undefined
                    }
                  >
                    {/* index — display numeral, muted when inactive */}
                    <span
                      className={cn(
                        "font-display text-base md:text-lg font-semibold tabular-nums w-6 text-right shrink-0",
                        isActive ? "grad-text" : "text-muted-foreground"
                      )}
                    >
                      {i + 1}
                    </span>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-display text-base md:text-lg font-medium truncate text-foreground">
                          {track.title}
                        </span>
                        {track.raga && (
                          <span
                            className="text-[10px] italic px-1.5 py-0 rounded shrink-0 border"
                            style={{
                              color: "color-mix(in oklch, var(--plum) 85%, var(--foreground))",
                              borderColor:
                                "color-mix(in oklch, var(--plum) 30%, transparent)",
                              backgroundColor:
                                "color-mix(in oklch, var(--plum) 10%, transparent)",
                            }}
                          >
                            {track.raga}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        <span className="text-foreground/80">
                          {track.artist}
                        </span>
                        <span className="mx-1.5 text-border">&middot;</span>
                        <span className="nums">{track.year}</span>
                        <span className="mx-1.5 text-border">&middot;</span>
                        <span className="nums">{track.tempo} BPM</span>
                      </p>
                    </div>

                    <ScoreBadge score={track.preferenceScore} />

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          className="text-muted-foreground hover:text-primary p-1.5 rounded-md min-w-9 min-h-9 flex items-center justify-center transition-colors"
                          aria-label={`Why ${track.title}? Show ranking rationale`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Info className="size-4" aria-hidden />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent
                        side="left"
                        className="max-w-xs text-xs text-balance"
                      >
                        <span className="block font-medium mb-1 text-primary-foreground">
                          Why this track
                        </span>
                        {track.rationale}
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </motion.section>
  );
}
