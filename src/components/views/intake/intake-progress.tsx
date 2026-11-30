"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { INTAKE_STEPS, type StepId } from "./intake-types";

// ─────────────────────────────────────────────────────────────────────────────
// StepStaff — a horizontal "music staff" with note-like dots for each step.
// A fill bar grows like a phrase under the staff as progress increases.
// Designed to feel musical, not clinical. Light/dark safe (tokens only).
// ─────────────────────────────────────────────────────────────────────────────
export function StepStaff({
  current,
  completed,
  onJump,
}: {
  current: StepId;
  completed: Set<StepId>;
  onJump?: (id: StepId) => void;
}) {
  const reduce = useReducedMotion();
  const idx = INTAKE_STEPS.findIndex((s) => s.id === current);
  const progress = (idx / (INTAKE_STEPS.length - 1)) * 100;

  return (
    <div
      className="flex w-full max-w-md items-center gap-2"
      role="group"
      aria-label="Intake wizard progress"
    >
      <div className="relative flex-1 h-10 flex items-center">
        {/* the staff line */}
        <div
          className="absolute left-0 right-0 h-px bg-border"
          aria-hidden="true"
        />
        {/* the fill phrase */}
        <motion.div
          className="absolute left-0 h-[3px] -translate-y-1/2 top-1/2 rounded-full bg-gradient-to-r from-[var(--ember)] to-[var(--gold)]"
          initial={false}
          animate={{ width: `${progress}%` }}
          transition={reduce ? { duration: 0 } : { duration: 0.5, ease: "easeOut" }}
          aria-hidden="true"
        />

        <div className="relative flex w-full justify-between">
          {INTAKE_STEPS.map((s) => {
            const isCurrent = s.id === current;
            const isDone = completed.has(s.id) && !isCurrent;
            const clickable = !!onJump && (isDone || s.id < current);
            return (
              <button
                key={s.id}
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onJump?.(s.id)}
                aria-label={`Step ${s.id}: ${s.label}. ${isCurrent ? "Current" : isDone ? "Completed" : "Upcoming"}`}
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "group relative flex flex-col items-center gap-1 rounded-md outline-none transition-transform",
                  clickable && "cursor-pointer hover:-translate-y-0.5",
                  !clickable && "cursor-default",
                  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                )}
              >
                <span
                  className={cn(
                    "block rounded-full border-2 transition-all duration-300",
                    isCurrent &&
                      "size-3.5 border-[var(--ember)] bg-[var(--ember)] shadow-[0_0_0_4px_color-mix(in_oklch,var(--ember)_22%,transparent)]",
                    isDone &&
                      "size-3 border-[var(--ember)] bg-[var(--ember)]",
                    !isCurrent &&
                      !isDone &&
                      "size-2.5 border-border bg-background"
                  )}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    "text-[10px] font-medium leading-none transition-colors hidden sm:block",
                    isCurrent
                      ? "text-foreground"
                      : isDone
                        ? "text-muted-foreground"
                        : "text-muted-foreground/60"
                  )}
                >
                  {s.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
