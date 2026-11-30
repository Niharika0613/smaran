"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { UserRound } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Field, StepHeading } from "./intake-field";
import {
  AVATAR_SWATCHES,
  CULTURE_PRESETS,
  DIAGNOSIS_PRESETS,
  type IntakeFormState,
} from "./intake-types";

interface StepBasicsProps {
  form: IntakeFormState;
  set: (patch: Partial<IntakeFormState>) => void;
  showErrors: boolean;
}

export function StepBasics({ form, set, showErrors }: StepBasicsProps) {
  const reduce = useReducedMotion();
  const nameErr =
    showErrors && form.name.trim().length < 2 ? "Name is required." : null;
  const yearNow = new Date().getFullYear();
  const byNum = Number(form.birthYear);
  const birthErr =
    showErrors &&
    !(Number.isInteger(byNum) && byNum >= 1900 && byNum <= yearNow)
      ? "Enter a valid birth year (1900–" + yearNow + ")."
      : null;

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
          eyebrow="Step 1 of 5"
          title="Whose evening are we composing?"
          icon={UserRound}
          description="A few essentials so the care-engine can place your loved one in time and culture. Everything here is editable later."
        />
      </motion.div>

      <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Field
          label="Full name"
          htmlFor="name"
          required
          error={nameErr}
          className="md:col-span-2"
        >
          <Input
            id="name"
            value={form.name}
            onChange={(e) => set({ name: e.target.value })}
            placeholder="e.g. Col. Ramesh Rao"
            autoComplete="off"
            aria-invalid={!!nameErr}
            className="min-h-11"
          />
        </Field>

        <Field
          label="Birth year"
          htmlFor="birthYear"
          required
          error={birthErr}
          hint="We use this to compute their reminiscence window (ages 15–25)."
        >
          <Input
            id="birthYear"
            type="number"
            inputMode="numeric"
            value={form.birthYear}
            onChange={(e) => set({ birthYear: e.target.value })}
            placeholder="e.g. 1948"
            min={1900}
            max={yearNow}
            aria-invalid={!!birthErr}
            className="min-h-11"
          />
        </Field>

        <Field
          label="Hometown"
          htmlFor="hometown"
          hint="City, state/province — helps anchor memories."
        >
          <Input
            id="hometown"
            value={form.hometown}
            onChange={(e) => set({ hometown: e.target.value })}
            placeholder="e.g. Pune, Maharashtra"
            className="min-h-11"
          />
        </Field>

        <Field label="Culture / tradition" htmlFor="culture" hint="Selects the song palette that will feel like home.">
          <Select
            value={form.culture}
            onValueChange={(v) => set({ culture: v })}
          >
            <SelectTrigger id="culture" className="w-full min-h-11">
              <SelectValue placeholder="Choose a tradition" />
            </SelectTrigger>
            <SelectContent>
              {CULTURE_PRESETS.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        {form.culture === "other" && (
          <Field
            label="Culture (custom)"
            htmlFor="cultureCustom"
            hint="Describe it in a word or two."
          >
            <Input
              id="cultureCustom"
              value={form.cultureCustom}
              onChange={(e) => set({ cultureCustom: e.target.value })}
              placeholder="e.g. Konkani, Goan"
              className="min-h-11"
            />
          </Field>
        )}

        <Field
          label="Primary language"
          htmlFor="primaryLanguage"
          hint="The language they think and dream in."
        >
          <Input
            id="primaryLanguage"
            value={form.primaryLanguage}
            onChange={(e) => set({ primaryLanguage: e.target.value })}
            placeholder="e.g. Marathi"
            className="min-h-11"
          />
        </Field>

        <Field
          label="Diagnosis"
          htmlFor="diagnosis"
          hint="Used only to seed the playlist tempo — not a clinical record."
        >
          <Select
            value={form.diagnosis}
            onValueChange={(v) => set({ diagnosis: v })}
          >
            <SelectTrigger id="diagnosis" className="w-full min-h-11">
              <SelectValue placeholder="Select a diagnosis" />
            </SelectTrigger>
            <SelectContent>
              {DIAGNOSIS_PRESETS.map((d) => (
                <SelectItem key={d.value} value={d.value}>
                  {d.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field
          label="Sundowning window"
          htmlFor="sundowningWindow"
          hint="The evening hours agitation tends to peak — e.g. 16:30-19:00. The lounge targets this window."
          className="md:col-span-2"
        >
          <Input
            id="sundowningWindow"
            value={form.sundowningWindow}
            onChange={(e) => set({ sundowningWindow: e.target.value })}
            placeholder="16:30-19:00"
            className="min-h-11"
          />
        </Field>
      </motion.div>

      <motion.div variants={item} className="flex flex-col gap-3">
        <p className="text-sm font-medium text-foreground/90">Avatar tint</p>
        <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Avatar tint">
          {AVATAR_SWATCHES.map((c) => {
            const selected = form.avatarColor === c;
            return (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={`Avatar tint ${c}`}
                onClick={() => set({ avatarColor: c })}
                className={
                  "size-9 rounded-full transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background" +
                  (selected
                    ? " ring-2 ring-ring ring-offset-2 ring-offset-background scale-105"
                    : " hover:scale-105")
                }
                style={{ backgroundColor: c }}
              />
            );
          })}
        </div>
      </motion.div>
    </motion.div>
  );
}
