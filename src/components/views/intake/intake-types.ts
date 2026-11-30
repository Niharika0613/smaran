"use client";

import type { RankedTrack } from "@/lib/types/smaran";

// ─────────────────────────────────────────────────────────────────────────────
// Intake wizard — shared types + helpers
// ─────────────────────────────────────────────────────────────────────────────

export type StepId = 1 | 2 | 3 | 4 | 5;

export interface StepMeta {
  id: StepId;
  label: string;
  hint: string;
}

export const INTAKE_STEPS: StepMeta[] = [
  { id: 1, label: "Patient", hint: "Basics" },
  { id: 2, label: "Medical", hint: "Clinical context" },
  { id: 3, label: "Songs", hint: "Era preferences" },
  { id: 4, label: "Memories", hint: "Photos & milestones" },
  { id: 5, label: "Generate", hint: "Review & create" },
];

export interface MilestoneDraft {
  uid: string;
  year: string;
  title: string;
  memoryDescription: string;
  songTitle: string;
  songArtist: string;
  songYear: string;
  photoUrl: string;
  photoCaption: string;
  photoYear: string;
}

export interface IntakeFormState {
  // Step 1 — basics
  name: string;
  birthYear: string;
  hometown: string;
  culture: string; // one of the preset keys or "other"
  cultureCustom: string;
  primaryLanguage: string;
  diagnosis: string;
  sundowningWindow: string;
  avatarColor: string;
  // Step 2 — medical
  medicalMode: "upload" | "manual";
  reportImageDataUrl: string | null;
  reportImageName: string | null;
  mmse: string;
  medicalNotes: string;
  onsetYear: string;
  severity: string;
  stage: string;
  comorbidities: string;
  medications: string;
  aiExtracted: boolean; // true once AI has prefilled (for the disclaimer emphasis)
  // Step 3 — preferences
  selectedTrackIds: string[];
  otherFavorites: string;
  // Step 4 — photos
  milestones: MilestoneDraft[];
}

export const CULTURE_PRESETS: { value: string; label: string }[] = [
  { value: "Marathi", label: "Marathi" },
  { value: "Hindustani", label: "Hindustani" },
  { value: "Bengali", label: "Bengali" },
  { value: "Tamil", label: "Tamil" },
  { value: "other", label: "Other / mixed" },
];

export const DIAGNOSIS_PRESETS: { value: string; label: string }[] = [
  { value: "Mild Alzheimer's", label: "Mild Alzheimer's" },
  { value: "Moderate Alzheimer's", label: "Moderate Alzheimer's" },
  { value: "Severe Alzheimer's", label: "Severe Alzheimer's" },
  { value: "Mild-Moderate Vascular Dementia", label: "Mild-Moderate Vascular Dementia" },
  { value: "Other", label: "Other" },
];

export const SEVERITY_PRESETS = ["Mild", "Moderate", "Severe"];
export const STAGE_PRESETS = ["Early", "Middle", "Late"];

export const AVATAR_SWATCHES = [
  "#b08968", // walnut-tan
  "#c08552", // amber-tan
  "#8a5a44", // chestnut
  "#a47551", // sienna
  "#7d6b57", // sage-bark
  "#9b6a4e", // terracotta
];

export function emptyMilestone(): MilestoneDraft {
  return {
    uid: `ms_${Math.random().toString(36).slice(2, 10)}`,
    year: "",
    title: "",
    memoryDescription: "",
    songTitle: "",
    songArtist: "",
    songYear: "",
    photoUrl: "",
    photoCaption: "",
    photoYear: "",
  };
}

export function initialFormState(): IntakeFormState {
  return {
    name: "",
    birthYear: "",
    hometown: "",
    culture: "Marathi",
    cultureCustom: "",
    primaryLanguage: "",
    diagnosis: "Mild Alzheimer's",
    sundowningWindow: "",
    avatarColor: AVATAR_SWATCHES[0],
    medicalMode: "upload",
    reportImageDataUrl: null,
    reportImageName: null,
    mmse: "",
    medicalNotes: "",
    onsetYear: "",
    severity: "",
    stage: "",
    comorbidities: "",
    medications: "",
    aiExtracted: false,
    selectedTrackIds: [],
    otherFavorites: "",
    milestones: [emptyMilestone()],
  };
}

// ── Era helpers ──────────────────────────────────────────────────────────────
export function computeEra(birthYear: number): { start: number; end: number } {
  return { start: birthYear + 15, end: birthYear + 25 };
}

export function finalCulture(form: IntakeFormState): string {
  return form.culture === "other" ? form.cultureCustom.trim() || "Other" : form.culture;
}

// ── Validation ───────────────────────────────────────────────────────────────
export function basicsIsValid(form: IntakeFormState): boolean {
  const n = form.name.trim();
  const by = Number(form.birthYear);
  const year = new Date().getFullYear();
  return n.length >= 2 && Number.isInteger(by) && by >= 1900 && by <= year;
}

// ── Build the POST /api/patients payload exactly per contract ────────────────
export function buildCreatePayload(form: IntakeFormState): Record<string, unknown> {
  const birthYear = Number(form.birthYear);
  const payload: Record<string, unknown> = {
    name: form.name.trim(),
    birthYear,
    hometown: form.hometown.trim(),
    culture: finalCulture(form),
    diagnosis: form.diagnosis,
    primaryLanguage: form.primaryLanguage.trim(),
    sundowningWindow: form.sundowningWindow.trim(),
    avatarColor: form.avatarColor,
  };

  // optional clinical context
  if (form.onsetYear.trim()) payload.onsetYear = Number(form.onsetYear);
  if (form.severity) payload.severity = form.severity;
  if (form.stage) payload.stage = form.stage;
  if (form.comorbidities.trim()) payload.comorbidities = form.comorbidities.trim();
  if (form.medications.trim()) payload.medications = form.medications.trim();

  // song preferences — only real selected trackIds
  const preferences = form.selectedTrackIds.map((trackId) => ({ trackId }));
  if (preferences.length) payload.preferences = preferences;

  // milestones with photos
  const milestones = form.milestones
    .filter((m) => m.title.trim() || m.memoryDescription.trim())
    .map((m) => {
      const out: Record<string, unknown> = {
        year: m.year.trim() ? Number(m.year) : birthYear,
        title: m.title.trim(),
        memoryDescription: m.memoryDescription.trim(),
      };
      if (m.songTitle.trim()) out.songTitle = m.songTitle.trim();
      if (m.songArtist.trim()) out.songArtist = m.songArtist.trim();
      if (m.songYear.trim()) out.songYear = Number(m.songYear);
      if (m.photoUrl.trim()) {
        out.photos = [
          {
            url: m.photoUrl.trim(),
            caption: m.photoCaption.trim(),
            year: m.photoYear.trim() ? Number(m.photoYear) : Number(out.year),
          },
        ];
      }
      return out;
    });
  if (milestones.length) payload.milestones = milestones;

  return payload;
}

// ── Types for API responses ──────────────────────────────────────────────────
export interface TrackListItem {
  id: string;
  title: string;
  artist: string;
  year: number;
  tempo: number;
  category: string;
  baseFrequency: number;
  moodTag: string;
  raga: string | null;
  durationSec: number;
}

export interface MedicalParseResult {
  onsetYear: number | null;
  durationYears: number | null;
  severity: string | null;
  stage: string | null;
  mmse: number | null;
  comorbidities: string[];
  medications: string[];
  notes: string;
  _raw?: boolean;
}

export interface PlaylistResponse {
  era: { start: number; end: number };
  targetBpm: number;
  tracks: RankedTrack[];
}

export interface ArchivalImageResult {
  url: string;
}

export interface PhotoCaptionResult {
  caption: string;
  tags: string[];
}
