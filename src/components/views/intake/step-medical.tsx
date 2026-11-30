"use client";

import * as React from "react";
import { useMutation } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import {
  FileImage,
  Loader2,
  ScanText,
  Stethoscope,
  Wand2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Field, StepHeading } from "./intake-field";
import {
  SEVERITY_PRESETS,
  STAGE_PRESETS,
  type IntakeFormState,
  type MedicalParseResult,
} from "./intake-types";
import { cn } from "@/lib/utils";

interface StepMedicalProps {
  form: IntakeFormState;
  set: (patch: Partial<IntakeFormState>) => void;
}

export function StepMedical({ form, set }: StepMedicalProps) {
  const reduce = useReducedMotion();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const parseMutation = useMutation({
    mutationFn: async (imageDataUrl: string): Promise<MedicalParseResult> => {
      const res = await fetch("/api/ai/medical-parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageDataUrl }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? "Medical parse failed");
      return json as MedicalParseResult;
    },
    onSuccess: (data) => {
      set({
        onsetYear: data.onsetYear != null ? String(data.onsetYear) : "",
        severity:
          data.severity && SEVERITY_PRESETS.includes(data.severity)
            ? data.severity
            : "",
        stage:
          data.stage && STAGE_PRESETS.includes(data.stage) ? data.stage : "",
        comorbidities: data.comorbidities?.length
          ? data.comorbidities.join(", ")
          : "",
        medications: data.medications?.length
          ? data.medications.join(", ")
          : "",
        mmse: data.mmse != null ? String(data.mmse) : "",
        medicalNotes: data.notes ?? "",
        aiExtracted: true,
      });
      if (data._raw) {
        toast("AI returned unstructured text — fields left for manual review.");
      } else {
        toast.success("Extracted from the report — please review each field.");
      }
    },
    onError: (e: Error) => toast.error(e.message || "Medical parse failed."),
  });

  function handleFile(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image of the report (photo or screenshot).");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Image is too large — please use one under 8 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === "string" ? reader.result : null;
      set({
        reportImageDataUrl: url,
        reportImageName: file.name,
        aiExtracted: false,
        medicalNotes: "",
        mmse: "",
      });
    };
    reader.onerror = () => toast.error("Could not read that image file.");
    reader.readAsDataURL(file);
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  };

  const variants = reduce
    ? { hidden: {}, visible: { transition: { staggerChildren: 0 } } }
    : { hidden: {}, visible: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } } };
  const item = reduce
    ? { hidden: {}, visible: {} }
    : {
        hidden: { opacity: 0, y: 14 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const } },
      };

  return (
    <motion.div variants={variants} initial="hidden" animate="visible" className="flex flex-col gap-7">
      <motion.div variants={item}>
        <StepHeading
          eyebrow="Step 2 of 5"
          title="Clinical context, gently captured"
          icon={Stethoscope}
          description="Upload a photograph of a medical report and let the AI prefill the fields, or enter them by hand. Either way — you review everything before filing."
        />
      </motion.div>

      {/* Mode segmented control */}
      <motion.div variants={item} className="flex flex-col gap-3">
        <div
          role="tablist"
          aria-label="Medical context input mode"
          className="inline-flex w-fit rounded-lg border border-border bg-muted/40 p-1"
        >
          <ModeButton
            active={form.medicalMode === "upload"}
            onClick={() => set({ medicalMode: "upload" })}
            icon={ScanText}
            label="Upload report (AI extract)"
          />
          <ModeButton
            active={form.medicalMode === "manual"}
            onClick={() => set({ medicalMode: "manual" })}
            icon={FileImage}
            label="Enter manually"
          />
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
          Extracted by AI from the uploaded report — caregiver-reviewed before
          filing. Not a clinical diagnostic system.
        </p>
      </motion.div>

      {form.medicalMode === "upload" && (
        <motion.div variants={item} className="flex flex-col gap-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = "";
            }}
            aria-label="Upload medical report image"
          />

          {form.reportImageDataUrl ? (
            <div className="flex flex-col md:flex-row gap-4 rounded-lg border border-border bg-card p-4">
              <div className="relative w-full md:w-48 aspect-square rounded-md overflow-hidden bg-muted">
                <img
                  src={form.reportImageDataUrl}
                  alt={
                    form.reportImageName
                      ? `Uploaded report preview: ${form.reportImageName}`
                      : "Uploaded report preview"
                  }
                  className="absolute inset-0 size-full object-contain"
                />
                <button
                  type="button"
                  onClick={() =>
                    set({
                      reportImageDataUrl: null,
                      reportImageName: null,
                      aiExtracted: false,
                    })
                  }
                  aria-label="Remove uploaded report"
                  className="absolute right-1.5 top-1.5 inline-flex size-8 items-center justify-center rounded-full bg-background/80 text-foreground backdrop-blur hover:bg-background"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="flex flex-1 flex-col gap-3 justify-center">
                <div className="flex flex-col gap-1">
                  <p className="text-sm font-medium text-foreground truncate">
                    {form.reportImageName ?? "Uploaded report"}
                  </p>
                  {form.aiExtracted && (
                    <Badge className="w-fit" variant="secondary">
                      AI-extracted — review below
                    </Badge>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="default"
                    onClick={() =>
                      form.reportImageDataUrl &&
                      parseMutation.mutate(form.reportImageDataUrl)
                    }
                    disabled={parseMutation.isPending}
                    className="min-h-11"
                  >
                    {parseMutation.isPending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Wand2 className="size-4" />
                    )}
                    {parseMutation.isPending
                      ? "Extracting…"
                      : form.aiExtracted
                        ? "Re-extract with AI"
                        : "Extract with AI"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="default"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-11"
                  >
                    <FileImage className="size-4" /> Replace
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDrop={onDrop}
              onDragOver={(e) => e.preventDefault()}
              className="group flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-border bg-muted/30 px-6 py-10 text-center transition-colors hover:border-[var(--ember)]/60 hover:bg-muted/50 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background min-h-44"
              aria-label="Upload a photo or screenshot of the medical report"
            >
              <span className="flex size-12 items-center justify-center rounded-full bg-accent text-[var(--ember)]">
                <ScanText className="size-5" />
              </span>
              <span className="flex flex-col gap-1">
                <span className="text-sm font-medium text-foreground">
                  Drop a report image here, or click to browse
                </span>
                <span className="text-xs text-muted-foreground">
                  Photo or screenshot of the medical report — PNG / JPG / WebP,
                  up to 8 MB.
                </span>
              </span>
            </button>
          )}
        </motion.div>
      )}

      {/* Manual fields — shown in both modes (reviewable / editable) */}
      <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Field
          label="Onset year"
          htmlFor="onsetYear"
          hint="Year symptoms or the disease were first noted."
        >
          <Input
            id="onsetYear"
            type="number"
            inputMode="numeric"
            value={form.onsetYear}
            onChange={(e) => set({ onsetYear: e.target.value })}
            placeholder="e.g. 2019"
            className="min-h-11"
          />
        </Field>

        <Field
          label="Severity"
          htmlFor="severity"
          hint="If known — Mild, Moderate, or Severe."
        >
          <Select
            value={form.severity}
            onValueChange={(v) => set({ severity: v })}
          >
            <SelectTrigger id="severity" className="w-full min-h-11">
              <SelectValue placeholder="Select severity" />
            </SelectTrigger>
            <SelectContent>
              {SEVERITY_PRESETS.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field
          label="Stage"
          htmlFor="stage"
          hint="Early, Middle, or Late."
        >
          <Select
            value={form.stage}
            onValueChange={(v) => set({ stage: v })}
          >
            <SelectTrigger id="stage" className="w-full min-h-11">
              <SelectValue placeholder="Select stage" />
            </SelectTrigger>
            <SelectContent>
              {STAGE_PRESETS.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field
          label="Comorbidities"
          htmlFor="comorbidities"
          hint="Other conditions, comma-separated."
        >
          <Input
            id="comorbidities"
            value={form.comorbidities}
            onChange={(e) => set({ comorbidities: e.target.value })}
            placeholder="e.g. Hypertension, mild hearing loss"
            className="min-h-11"
          />
        </Field>

        <Field
          label="Medications"
          htmlFor="medications"
          hint="Current medications, comma-separated."
          className="md:col-span-2"
        >
          <Input
            id="medications"
            value={form.medications}
            onChange={(e) => set({ medications: e.target.value })}
            placeholder="e.g. Donepezil 5mg"
            className="min-h-11"
          />
        </Field>

        {/* Read-only AI hints */}
        {(form.mmse || form.medicalNotes) && (
          <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4 rounded-lg border border-dashed border-border bg-muted/30 p-4">
            {form.mmse && (
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  MMSE (read-only)
                </span>
                <span className="font-display text-2xl text-foreground">
                  {form.mmse}
                  <span className="text-sm text-muted-foreground"> / 30</span>
                </span>
              </div>
            )}
            {form.medicalNotes && (
              <div className="flex flex-col gap-1 md:col-span-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  AI summary (read-only)
                </span>
                <p className="text-sm text-foreground/80 leading-relaxed">
                  {form.medicalNotes}
                </p>
              </div>
            )}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

function ModeButton({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-all min-h-11",
        active
          ? "bg-background text-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      <Icon className="size-4" />
      {label}
    </button>
  );
}
