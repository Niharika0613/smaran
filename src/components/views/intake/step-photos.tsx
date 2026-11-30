"use client";

import * as React from "react";
import { useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import {
  ImagePlus,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Type,
  Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { StepHeading } from "./intake-field";
import {
  emptyMilestone,
  type ArchivalImageResult,
  type IntakeFormState,
  type MilestoneDraft,
  type PhotoCaptionResult,
} from "./intake-types";
import { cn } from "@/lib/utils";

interface StepPhotosProps {
  form: IntakeFormState;
  set: (patch: Partial<IntakeFormState>) => void;
}

export function StepPhotos({ form, set }: StepPhotosProps) {
  const reduce = useReducedMotion();

  function updateMilestone(uid: string, patch: Partial<MilestoneDraft>) {
    set({
      milestones: form.milestones.map((m) =>
        m.uid === uid ? { ...m, ...patch } : m
      ),
    });
  }

  function addMilestone() {
    set({ milestones: [...form.milestones, emptyMilestone()] });
  }

  function removeMilestone(uid: string) {
    set({
      milestones:
        form.milestones.length > 1
          ? form.milestones.filter((m) => m.uid !== uid)
          : form.milestones,
    });
  }

  const captionMutation = useMutation({
    mutationFn: async ({
      uid,
      photoUrl,
    }: {
      uid: string;
      photoUrl: string;
    }): Promise<{ uid: string } & PhotoCaptionResult> => {
      const res = await fetch("/api/ai/photo-caption", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoUrl }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? "Caption failed");
      return { uid, caption: json.caption, tags: json.tags ?? [] };
    },
    onSuccess: (data) => {
      updateMilestone(data.uid, { photoCaption: data.caption });
      toast.success("Caption drafted from the photo.");
    },
    onError: (e: Error) => toast.error(e.message || "Caption failed."),
  });

  const archivalMutation = useMutation({
    mutationFn: async ({
      uid,
      prompt,
    }: {
      uid: string;
      prompt: string;
    }): Promise<{ uid: string } & ArchivalImageResult> => {
      const res = await fetch("/api/ai/archival-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? "Image generation failed");
      return { uid, url: json.url };
    },
    onSuccess: (data) => {
      updateMilestone(data.uid, { photoUrl: data.url });
      toast.success("Archival photo generated.");
    },
    onError: (e: Error) => toast.error(e.message || "Image generation failed."),
  });

  function buildPrompt(m: MilestoneDraft): string {
    const yr = m.year.trim() || form.birthYear || "";
    const title = m.title.trim() || "a family memory";
    return `${title}, around ${yr}, ${finalCulture()} India, authentic period scene`;
  }

  function finalCulture(): string {
    return form.culture === "other"
      ? form.cultureCustom.trim() || "Indian"
      : form.culture;
  }

  const container = reduce
    ? { hidden: {}, visible: { transition: { staggerChildren: 0 } } }
    : { hidden: {}, visible: { transition: { staggerChildren: 0.05, delayChildren: 0.03 } } };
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
          eyebrow="Step 4 of 5 · optional"
          title="Photos that hold the memory"
          icon={ImagePlus}
          description="Anchor each milestone to a moment, a song, and a photograph. We can auto-caption an existing photo or generate a dignified archival placeholder. Start with one — add as many as you like."
        />
      </motion.div>

      <div className="flex flex-col gap-5">
        <AnimatePresence initial={false}>
          {form.milestones.map((m, i) => (
            <motion.div
              key={m.uid}
              layout
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? {} : { opacity: 0, y: -8, height: 0 }}
              transition={{ duration: 0.3 }}
              className="rounded-xl border border-border bg-card p-4 md:p-5 flex flex-col gap-4"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-lg font-semibold text-foreground">
                  Memory {i + 1}
                </h3>
                {form.milestones.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeMilestone(m.uid)}
                    aria-label={`Remove memory ${i + 1}`}
                    className="text-muted-foreground hover:text-destructive min-h-9"
                  >
                    <Trash2 className="size-4" /> Remove
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FieldInput
                  label="Year"
                  id={`ms-year-${m.uid}`}
                  value={m.year}
                  onChange={(v) => updateMilestone(m.uid, { year: v })}
                  placeholder="e.g. 1968"
                  type="number"
                />
                <div className="md:col-span-2">
                  <FieldInput
                    label="Title"
                    id={`ms-title-${m.uid}`}
                    value={m.title}
                    onChange={(v) => updateMilestone(m.uid, { title: v })}
                    placeholder="e.g. First Posting — Kashmir Valley"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor={`ms-desc-${m.uid}`}
                  className="text-sm font-medium text-foreground/90"
                >
                  What happened?
                </label>
                <Textarea
                  id={`ms-desc-${m.uid}`}
                  value={m.memoryDescription}
                  onChange={(e) =>
                    updateMilestone(m.uid, { memoryDescription: e.target.value })
                  }
                  placeholder="A sentence or two — scents, sounds, who was there. This becomes the spoken narrative in the lounge."
                  className="min-h-24"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FieldInput
                  label="Linked song title (optional)"
                  id={`ms-song-${m.uid}`}
                  value={m.songTitle}
                  onChange={(v) => updateMilestone(m.uid, { songTitle: v })}
                  placeholder="e.g. Mere Sapno Ki Rani"
                />
                <FieldInput
                  label="Artist (optional)"
                  id={`ms-artist-${m.uid}`}
                  value={m.songArtist}
                  onChange={(v) => updateMilestone(m.uid, { songArtist: v })}
                  placeholder="e.g. Kishore Kumar"
                />
                <FieldInput
                  label="Song year (optional)"
                  id={`ms-songyear-${m.uid}`}
                  value={m.songYear}
                  onChange={(v) => updateMilestone(m.uid, { songYear: v })}
                  placeholder="e.g. 1969"
                  type="number"
                />
              </div>

              {/* Photo */}
              <div className="grid grid-cols-1 md:grid-cols-[12rem_1fr] gap-4">
                <PhotoThumb url={m.photoUrl} caption={m.photoCaption} />
                <div className="flex flex-col gap-3">
                  <FieldInput
                    label="Photo URL (optional)"
                    id={`ms-photo-${m.uid}`}
                    value={m.photoUrl}
                    onChange={(v) => updateMilestone(m.uid, { photoUrl: v })}
                    placeholder="/archival/... or https://..."
                  />
                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor={`ms-cap-${m.uid}`}
                      className="text-sm font-medium text-foreground/90"
                    >
                      Caption
                    </label>
                    <Textarea
                      id={`ms-cap-${m.uid}`}
                      value={m.photoCaption}
                      onChange={(e) =>
                        updateMilestone(m.uid, { photoCaption: e.target.value })
                      }
                      placeholder="Alt-text for the lounge voiceover."
                      className="min-h-16"
                    />
                  </div>
                  <FieldInput
                    label="Photo year"
                    id={`ms-photoyear-${m.uid}`}
                    value={m.photoYear}
                    onChange={(v) => updateMilestone(m.uid, { photoYear: v })}
                    placeholder="defaults to memory year"
                    type="number"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={
                        !m.photoUrl.trim() || captionMutation.isPending
                      }
                      onClick={() =>
                        captionMutation.mutate({
                          uid: m.uid,
                          photoUrl: m.photoUrl.trim(),
                        })
                      }
                      className="min-h-9"
                    >
                      {captionMutation.isPending &&
                      captionMutation.variables?.uid === m.uid ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Type className="size-4" />
                      )}
                      Auto-caption
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={
                        !m.title.trim() || archivalMutation.isPending
                      }
                      onClick={() =>
                        archivalMutation.mutate({
                          uid: m.uid,
                          prompt: buildPrompt(m),
                        })
                      }
                      className="min-h-9"
                    >
                      {archivalMutation.isPending &&
                      archivalMutation.variables?.uid === m.uid ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Wand2 className="size-4" />
                      )}
                      Generate archival photo
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={addMilestone}
        className="self-start min-h-11"
      >
        <Plus className="size-4" /> Add memory
      </Button>

      <p className="text-xs text-muted-foreground leading-relaxed flex items-start gap-2">
        <Sparkles className="size-3.5 mt-0.5 shrink-0 text-[var(--ember)]" aria-hidden="true" />
        Skip this step if you don&apos;t have photos handy — you can add them
        later from the Care Console. Memories enrich the lounge narrative and
        the explainable playlist.
      </p>
    </motion.div>
  );
}

function FieldInput({
  label,
  id,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: "text" | "number";
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground/90">
        {label}
      </label>
      <Input
        id={id}
        type={type}
        inputMode={type === "number" ? "numeric" : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-h-11"
      />
    </div>
  );
}

function PhotoThumb({ url, caption }: { url: string; caption: string }) {
  if (!url.trim()) {
    return (
      <div
        className="aspect-square w-full md:w-48 rounded-lg border border-dashed border-border bg-muted/30 flex items-center justify-center"
        aria-hidden="true"
      >
        <ImagePlus className="size-6 text-muted-foreground/50" />
      </div>
    );
  }
  return (
    <div className="aspect-square w-full md:w-48 rounded-lg overflow-hidden border border-border bg-muted relative">
      <img
        src={url}
        alt={caption || "Milestone photo"}
        className={cn(
          "absolute inset-0 size-full object-cover archival-photo"
        )}
      />
    </div>
  );
}
