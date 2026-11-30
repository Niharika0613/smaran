"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";

// ─────────────────────────────────────────────────────────────────────────────
// Small shared field primitives — keep step components consistent + accessible.
// ─────────────────────────────────────────────────────────────────────────────

export function Field({
  label,
  htmlFor,
  hint,
  required,
  error,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  required?: boolean;
  error?: string | null;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label
        htmlFor={htmlFor}
        className="text-sm font-medium text-foreground/90 flex items-center gap-1"
      >
        {label}
        {required && (
          <span className="text-[var(--ember)]" aria-hidden="true">
            *
          </span>
        )}
      </Label>
      {children}
      {hint && !error && (
        <p className="text-xs text-muted-foreground leading-relaxed">{hint}</p>
      )}
      {error && (
        <p
          role="alert"
          className="text-xs text-destructive leading-relaxed"
        >
          {error}
        </p>
      )}
    </div>
  );
}

// A labeled section header for inside a step card.
export function StepHeading({
  eyebrow,
  title,
  description,
  icon: Icon,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        {Icon && (
          <span
            className="flex size-9 items-center justify-center rounded-full bg-accent text-[var(--ember)]"
            aria-hidden="true"
          >
            <Icon className="size-4" />
          </span>
        )}
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ember)]">
          {eyebrow}
        </span>
      </div>
      <h2 className="font-display text-2xl md:text-3xl font-semibold tracking-tight text-foreground">
        {title}
      </h2>
      {description && (
        <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">
          {description}
        </p>
      )}
    </div>
  );
}
