"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useMutation } from "@tanstack/react-query";
import { Music4, ImageOff, ScanEye } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { MilestoneDTO, PatientDTO, PhotoDTO } from "@/lib/types/smaran";

interface TimelineTabProps {
  patient: PatientDTO;
}

function MilestonePhoto({ photo }: { photo: PhotoDTO }) {
  const [errored, setErrored] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (errored || !photo.url) {
    return (
      <div
        className={cn(
          "photo-fallback relative flex h-20 w-20 items-center justify-center rounded-md border border-border text-muted-foreground"
        )}
        aria-label={photo.caption || "Archival photograph unavailable"}
        role="img"
      >
        <ImageOff className="size-4" aria-hidden="true" />
        <span className="sr-only">{photo.caption || "Photo unavailable"}</span>
      </div>
    );
  }

  return (
    <div className="relative h-20 w-20 overflow-hidden rounded-md border border-border">
      {!loaded && (
        <div className="photo-fallback absolute inset-0" aria-hidden="true" />
      )}
      <img
        src={photo.url}
        alt={photo.caption || `Photograph from ${photo.year}`}
        onError={() => setErrored(true)}
        onLoad={() => setLoaded(true)}
        className={cn(
          "archival-photo h-full w-full object-cover transition-opacity duration-500",
          loaded ? "opacity-100" : "opacity-0"
        )}
        loading="lazy"
      />
    </div>
  );
}

function AutoCaptionButton({ photoUrl }: { photoUrl: string }) {
  const mut = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/ai/photo-caption", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoUrl }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "Caption failed");
      }
      return (await res.json()) as { caption: string; tags?: string[] };
    },
    onSuccess: (data) => {
      toast.success(data.caption, {
        description: data.tags?.length ? data.tags.join(" · ") : undefined,
      });
    },
    onError: (err: Error) => toast.error(err.message),
  });
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        mut.mutate();
      }}
      disabled={mut.isPending}
      className="inline-flex items-center gap-1 text-[10px] text-primary hover:underline disabled:opacity-60"
      aria-label="Generate an accessibility caption with AI"
    >
      <ScanEye className="size-3" aria-hidden="true" />
      {mut.isPending ? "Captioning…" : "Auto-caption"}
    </button>
  );
}

function MilestoneNode({
  milestone,
  index,
}: {
  milestone: MilestoneDTO;
  index: number;
}) {
  const hasSong = Boolean(milestone.songTitle);
  const photos = milestone.photos ?? [];

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.06, 0.4) }}
      className="relative pl-8"
      aria-labelledby={`milestone-${milestone.id}-title`}
    >
      {/* timeline dot */}
      <span
        className="absolute left-[-31px] top-2 size-3.5 rounded-full border-2 border-background bg-primary shadow-sm"
        aria-hidden="true"
      />
      <div className="flex flex-col gap-2 pb-6">
        <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-display text-3xl leading-none text-foreground">
            {milestone.year}
          </span>
          <h3
            id={`milestone-${milestone.id}-title`}
            className="font-display text-xl text-foreground"
          >
            {milestone.title}
          </h3>
        </header>

        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
          {milestone.memoryDescription}
        </p>

        {hasSong && (
          <div className="inline-flex items-center gap-2 rounded-md border border-border bg-secondary/60 px-3 py-1.5 text-xs text-secondary-foreground">
            <Music4 className="size-3.5 text-primary" aria-hidden="true" />
            <span>
              {milestone.songTitle}
              {milestone.songArtist ? ` — ${milestone.songArtist}` : ""}
              {milestone.songYear ? `, ${milestone.songYear}` : ""}
            </span>
          </div>
        )}

        {photos.length > 0 && (
          <div
            className="mt-1 flex flex-wrap gap-2"
            role="group"
            aria-label="Anchored photographs"
          >
            {photos.map((ph) => (
              <figure key={ph.id} className="flex flex-col items-start gap-1">
                <MilestonePhoto photo={ph} />
                <figcaption className="max-w-[5rem] text-[10px] leading-tight text-muted-foreground">
                  {ph.year}
                </figcaption>
                <AutoCaptionButton photoUrl={ph.url} />
              </figure>
            ))}
          </div>
        )}
      </div>
    </motion.article>
  );
}

export function TimelineTab({ patient }: TimelineTabProps) {
  const milestones = [...patient.milestones].sort((a, b) => a.year - b.year);

  if (milestones.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
        No memory milestones have been recorded for {patient.name} yet.
      </div>
    );
  }

  return (
    <section aria-label="Memory timeline" className="space-y-1">
      <header className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-lg text-foreground">
          Autobiographical Memory Timeline
        </h2>
        <p className="text-xs text-muted-foreground">
          {milestones.length} milestone{milestones.length === 1 ? "" : "s"} ·
          era {patient.eraStart}–{patient.eraEnd} ·{" "}
          {format(new Date(), "MMM d, yyyy")}
        </p>
      </header>

      <div
        className="relative ml-2 border-l-2 border-border"
        role="list"
        aria-label="Milestone nodes"
      >
        {milestones.map((m, i) => (
          <div key={m.id} role="listitem">
            <MilestoneNode milestone={m} index={i} />
          </div>
        ))}
      </div>
    </section>
  );
}
