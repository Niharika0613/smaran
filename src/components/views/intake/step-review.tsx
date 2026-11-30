"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Disc3,
  HeartHandshake,
  ImagePlus,
  Music2,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { StepHeading } from "./intake-field";
import {
  computeEra,
  finalCulture,
  type IntakeFormState,
} from "./intake-types";

interface StepReviewProps {
  form: IntakeFormState;
  onCreate: () => void;
  creating: boolean;
  onEdit: (step: 1 | 2 | 3 | 4) => void;
}

export function StepReview({ form, onCreate, creating, onEdit }: StepReviewProps) {
  const reduce = useReducedMotion();
  const birthYear = Number(form.birthYear);
  const era =
    Number.isInteger(birthYear) && birthYear >= 1900
      ? computeEra(birthYear)
      : null;
  const validMilestones = form.milestones.filter(
    (m) => m.title.trim() || m.memoryDescription.trim()
  );

  const container = reduce
    ? { hidden: {}, visible: { transition: { staggerChildren: 0 } } }
    : { hidden: {}, visible: { transition: { staggerChildren: 0.07, delayChildren: 0.04 } } };
  const item = reduce
    ? { hidden: {}, visible: {} }
    : {
        hidden: { opacity: 0, y: 14 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const } },
      };

  return (
    <motion.div variants={container} initial="hidden" animate="visible" className="flex flex-col gap-6">
      <motion.div variants={item}>
        <StepHeading
          eyebrow="Step 5 of 5"
          title="Review, then let it sing"
          icon={Disc3}
          description="One last look before we compose their evening. You can jump back to any step — nothing is filed until you press generate."
        />
      </motion.div>

      <motion.div variants={item} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Basics */}
        <ReviewCard
          icon={UserRound}
          title="Patient"
          onEdit={() => onEdit(1)}
        >
          <ReviewRow label="Name" value={form.name || "—"} />
          <ReviewRow label="Born" value={form.birthYear ? String(form.birthYear) : "—"} />
          <ReviewRow label="Hometown" value={form.hometown || "—"} />
          <ReviewRow label="Culture" value={finalCulture(form) || "—"} />
          <ReviewRow label="Language" value={form.primaryLanguage || "—"} />
          <ReviewRow label="Diagnosis" value={form.diagnosis || "—"} />
          <ReviewRow label="Sundowning" value={form.sundowningWindow || "—"} />
          {era && (
            <div className="mt-2">
              <Badge variant="secondary">
                Reminiscence era {era.start}–{era.end}
              </Badge>
            </div>
          )}
        </ReviewCard>

        {/* Clinical */}
        <ReviewCard
          icon={Stethoscope}
          title="Clinical context"
          onEdit={() => onEdit(2)}
        >
          <ReviewRow label="Onset" value={form.onsetYear || "—"} />
          <ReviewRow label="Severity" value={form.severity || "—"} />
          <ReviewRow label="Stage" value={form.stage || "—"} />
          <ReviewRow label="Comorbidities" value={form.comorbidities || "—"} />
          <ReviewRow label="Medications" value={form.medications || "—"} />
          {form.mmse && <ReviewRow label="MMSE" value={`${form.mmse} / 30`} />}
          {form.aiExtracted && (
            <Badge variant="secondary" className="mt-2">
              AI-extracted · caregiver-reviewed
            </Badge>
          )}
        </ReviewCard>

        {/* Preferences */}
        <ReviewCard
          icon={Music2}
          title="Song preferences"
          onEdit={() => onEdit(3)}
        >
          <ReviewRow
            label="Selected"
            value={`${form.selectedTrackIds.length} song${form.selectedTrackIds.length === 1 ? "" : "s"}`}
          />
          {form.otherFavorites.trim() && (
            <ReviewRow label="Other favorites" value={form.otherFavorites.trim()} />
          )}
          {!form.selectedTrackIds.length && !form.otherFavorites.trim() && (
            <p className="text-xs text-muted-foreground">
              None selected — the engine will seed from era + tempo alone.
            </p>
          )}
        </ReviewCard>

        {/* Milestones */}
        <ReviewCard
          icon={ImagePlus}
          title="Memories & photos"
          onEdit={() => onEdit(4)}
        >
          <ReviewRow
            label="Milestones"
            value={`${validMilestones.length}`}
          />
          {validMilestones.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              None added — the lounge will work without photos.
            </p>
          ) : (
            <ul className="mt-1 flex flex-col gap-1.5 text-sm">
              {validMilestones.map((m) => (
                <li key={m.uid} className="flex flex-col">
                  <span className="text-foreground truncate">
                    {m.year.trim() ? `${m.year} — ` : ""}
                    {m.title.trim() || "Untitled memory"}
                  </span>
                  {m.songTitle.trim() && (
                    <span className="text-xs text-muted-foreground truncate">
                      ↳ {m.songTitle}
                      {m.songArtist.trim() ? ` · ${m.songArtist}` : ""}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </ReviewCard>
      </motion.div>

      <motion.div variants={item} className="flex flex-col items-center gap-4 pt-2">
        <Button
          type="button"
          size="lg"
          onClick={onCreate}
          disabled={creating}
          className="min-h-12 px-8 text-base"
        >
          <HeartHandshake className="size-4" />
          {creating ? "Composing…" : "Create patient & generate playlist"}
        </Button>
        <p className="text-xs text-muted-foreground text-center max-w-md leading-relaxed">
          Creates the patient, seeds the explainable care-engine with their era
          and preferences, and ranks an iso-ordered 12-track evening playlist.
        </p>
      </motion.div>

      <Separator className="my-1" />
    </motion.div>
  );
}

function ReviewCard({
  icon: Icon,
  title,
  onEdit,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-full bg-accent text-[var(--ember)]">
            <Icon className="size-4" />
          </span>
          <h3 className="font-display text-lg font-semibold text-foreground">
            {title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="text-xs text-muted-foreground hover:text-foreground underline-offset-4 hover:underline min-h-9 px-2"
        >
          Edit
        </button>
      </div>
      <div className="flex flex-col gap-1.5">{children}</div>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 text-sm">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="text-foreground text-right max-w-[60%] break-words">
        {value}
      </span>
    </div>
  );
}
