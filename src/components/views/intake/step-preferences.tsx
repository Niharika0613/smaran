"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Music2, Sparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { StepHeading } from "./intake-field";
import {
  computeEra,
  type IntakeFormState,
  type TrackListItem,
} from "./intake-types";
import { cn } from "@/lib/utils";

interface StepPreferencesProps {
  form: IntakeFormState;
  set: (patch: Partial<IntakeFormState>) => void;
}

export function StepPreferences({ form, set }: StepPreferencesProps) {
  const reduce = useReducedMotion();
  const birthYear = Number(form.birthYear);
  const hasValidBirth = Number.isInteger(birthYear) && birthYear >= 1900;
  const baseEra = hasValidBirth ? computeEra(birthYear) : { start: 0, end: 0 };

  // If the primary era returns < 3 songs, widen the window by ±3 years.
  const [widened, setWidened] = React.useState(false);
  const era = widened
    ? { start: baseEra.start - 3, end: baseEra.end + 3 }
    : baseEra;

  const tracksQuery = useQuery({
    queryKey: ["intake-tracks", era.start, era.end],
    queryFn: async () => {
      const res = await fetch(
        `/api/tracks?eraStart=${era.start}&eraEnd=${era.end}`
      );
      if (!res.ok) throw new Error("Could not load the song library.");
      const json = (await res.json()) as { tracks: TrackListItem[] };
      return json.tracks;
    },
    enabled: hasValidBirth,
  });

  // Widen if the primary fetch returned too few songs.
  React.useEffect(() => {
    if (!widened && tracksQuery.data && tracksQuery.data.length < 3) {
      setWidened(true);
    }
  }, [tracksQuery.data, widened]);

  // Reset widened when birthYear changes.
  React.useEffect(() => {
    setWidened(false);
  }, [form.birthYear]);

  const tracks = tracksQuery.data ?? [];
  const selected = new Set(form.selectedTrackIds);

  function toggle(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    set({ selectedTrackIds: Array.from(next) });
  }

  const container = reduce
    ? { hidden: {}, visible: { transition: { staggerChildren: 0 } } }
    : { hidden: {}, visible: { transition: { staggerChildren: 0.05, delayChildren: 0.04 } } };
  const item = reduce
    ? { hidden: {}, visible: {} }
    : {
        hidden: { opacity: 0, y: 12 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const } },
      };

  return (
    <motion.div variants={container} initial="hidden" animate="visible" className="flex flex-col gap-6">
      <motion.div variants={item}>
        <StepHeading
          eyebrow="Step 3 of 5"
          title="Songs from the years that stayed"
          icon={Music2}
          description="We anchor on the music of their youth — the decade when long-term memories locked in. Tap the songs they'd still hum today."
        />
      </motion.div>

      {hasValidBirth ? (
        <motion.div
          variants={item}
          className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-gradient-to-br from-accent/60 to-transparent px-4 py-3"
          role="status"
          aria-live="polite"
        >
          <Sparkles className="size-4 text-[var(--ember)]" aria-hidden="true" />
          <p className="text-sm text-foreground">
            Songs from{" "}
            <span className="font-display text-lg font-semibold text-[var(--ember)]">
              {baseEra.start}
            </span>
            {" – "}
            <span className="font-display text-lg font-semibold text-[var(--ember)]">
              {baseEra.end}
            </span>{" "}
            — their youth, when memories locked in.
          </p>
          {widened && (
            <Badge variant="secondary" className="ml-auto">
              widened ±3 yrs (sparse era)
            </Badge>
          )}
        </motion.div>
      ) : (
        <motion.div variants={item} className="text-sm text-muted-foreground">
          Go back to Step 1 and enter a birth year to load their era.
        </motion.div>
      )}

      <motion.div variants={item} className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-foreground/90">
          {selected.size} song{selected.size === 1 ? "" : "s"} selected
        </p>
        {selected.size > 0 && (
          <button
            type="button"
            onClick={() => set({ selectedTrackIds: [] })}
            className="text-xs text-muted-foreground hover:text-foreground underline-offset-4 hover:underline min-h-9"
          >
            Clear selection
          </button>
        )}
      </motion.div>

      {tracksQuery.isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
      )}

      {tracksQuery.isError && (
        <p className="text-sm text-destructive" role="alert">
          Could not load songs. You can still continue — preferences are
          optional.
        </p>
      )}

      {!tracksQuery.isLoading && tracks.length > 0 && (
        <ScrollArea className="max-h-[28rem] -mx-1 px-1">
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pr-2"
            role="group"
            aria-label="Era-appropriate songs — multi-select"
          >
            {tracks.map((t) => {
              const isSelected = selected.has(t.id);
              return (
                <motion.button
                  key={t.id}
                  type="button"
                  variants={item}
                  onClick={() => toggle(t.id)}
                  aria-pressed={isSelected}
                  aria-label={`${isSelected ? "Deselect" : "Select"} ${t.title} by ${t.artist}, ${t.year}, ${t.tempo} BPM, ${t.moodTag}`}
                  className={cn(
                    "group relative flex flex-col gap-2 rounded-lg border p-4 text-left transition-all outline-none min-h-24",
                    "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    isSelected
                      ? "border-[var(--ember)] bg-accent/70 shadow-[0_0_0_1px_var(--ember)]"
                      : "border-border bg-card hover:border-[var(--ember)]/50 hover:bg-accent/40"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="font-display text-base font-semibold leading-tight text-foreground truncate">
                        {t.title}
                      </span>
                      <span className="text-xs text-muted-foreground truncate">
                        {t.artist}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full border transition-all",
                        isSelected
                          ? "border-[var(--ember)] bg-[var(--ember)] text-[var(--cream)]"
                          : "border-border text-transparent group-hover:border-[var(--ember)]/50"
                      )}
                      aria-hidden="true"
                    >
                      <Check className="size-3.5" />
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span>{t.year}</span>
                    <span aria-hidden="true">·</span>
                    <span>{t.tempo} BPM</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--ember)]/90">{t.moodTag}</span>
                    {t.raga && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{t.raga}</span>
                      </>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </ScrollArea>
      )}

      {!tracksQuery.isLoading &&
        !tracksQuery.isError &&
        hasValidBirth &&
        tracks.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No songs in this era yet. You can note other favorites below and
            continue.
          </p>
        )}

      <motion.div variants={item} className="flex flex-col gap-2">
        <label
          htmlFor="otherFavorites"
          className="text-sm font-medium text-foreground/90"
        >
          Other favorites{" "}
          <span className="text-xs font-normal text-muted-foreground">
            (optional — free text)
          </span>
        </label>
        <Textarea
          id="otherFavorites"
          value={form.otherFavorites}
          onChange={(e) => set({ otherFavorites: e.target.value })}
          placeholder="e.g. Old Hindi film songs from the radio; Sunday morning abhang; anything by Mukesh…"
          className="min-h-20"
        />
        <p className="text-xs text-muted-foreground leading-relaxed">
          These help shape future sessions even if they aren&apos;t in the
          catalog yet.
        </p>
      </motion.div>
    </motion.div>
  );
}
