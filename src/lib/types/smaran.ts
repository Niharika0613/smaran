// Smaran shared types — mirror Prisma models + API response shapes.
// Used by client views and API routes.

export type View = "landing" | "app" | "lounge" | "intake" | "portal";

export type SessionAction = "skip" | "replay" | "complete" | "zoom" | "dwell";

export interface PhotoDTO {
  id: string;
  url: string;
  caption: string;
  year: number;
  isArchival: boolean;
}

export interface MilestoneDTO {
  id: string;
  patientId: string;
  year: number;
  title: string;
  memoryDescription: string;
  songTitle: string | null;
  songArtist: string | null;
  songYear: number | null;
  photos: PhotoDTO[];
}

export interface MmseRecordDTO {
  id: string;
  patientId: string;
  date: string; // ISO
  score: number; // /30
  note: string | null;
}

export interface PhysicianNoteDTO {
  id: string;
  patientId: string;
  date: string; // ISO
  author: string;
  content: string;
  source: "manual" | "ai-assist";
}

export interface TrackDTO {
  id: string;
  title: string;
  artist: string;
  year: number;
  tempo: number; // BPM
  category: string;
  baseFrequency: number; // Hz
  moodTag: string;
  raga: string | null;
  durationSec: number;
  preferenceScore?: number;
}

export interface VitalsSnapshotDTO {
  id: string;
  patientId: string;
  timestamp: string; // ISO
  heartRate: number;
  spo2: number;
  stressIndex: number;
  state: "agitation" | "baseline" | "deep-relaxation";
  note: string | null;
}

export interface SessionEventDTO {
  id: string;
  patientId: string;
  trackId: string;
  action: SessionAction;
  weight: number;
  durationSec: number;
  createdAt: string; // ISO
}

export interface PatientPreferenceDTO {
  id: string;
  patientId: string;
  trackId: string;
  note: string | null;
}

export interface PatientDTO {
  id: string;
  name: string;
  birthYear: number;
  hometown: string;
  culture: string;
  diagnosis: string;
  primaryLanguage: string;
  sundowningWindow: string;
  avatarColor: string;
  // clinical context (AI-extracted from medical report or manual)
  onsetYear: number | null;
  severity: string | null;
  stage: string | null;
  comorbidities: string | null;
  medications: string | null;
  milestones: MilestoneDTO[];
  mmseRecords: MmseRecordDTO[];
  physicianNotes: PhysicianNoteDTO[];
  vitalsSnapshots: VitalsSnapshotDTO[];
  sessionEvents: SessionEventDTO[];
  preferences: PatientPreferenceDTO[];
  eraStart: number; // birthYear + 15
  eraEnd: number; // birthYear + 25
  totalListenSec: number;
  sessionCount: number;
}

export interface PatientSummaryDTO {
  id: string;
  name: string;
  birthYear: number;
  hometown: string;
  culture: string;
  diagnosis: string;
  primaryLanguage: string;
  sundowningWindow: string;
  avatarColor: string;
  eraStart: number;
  eraEnd: number;
  milestoneCount: number;
  sessionCount: number;
  latestMmse: number | null;
  severity: string | null;
  stage: string | null;
}

export interface RankedTrack extends TrackDTO {
  preferenceScore: number;
  rationale: string; // explainable reason for ranking
}

export interface IsoConfig {
  startBpm: number;
  targetBpm: number;
  durationMin: number;
  rolloffHz: number;
  binauralHz: number;
  baseFrequency: number;
}

export const ACTION_WEIGHTS: Record<SessionAction, number> = {
  skip: -1,
  replay: 2,
  complete: 2,
  zoom: 3,
  dwell: 3,
};
