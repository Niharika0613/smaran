import { db } from "@/lib/db";
import type {
  PatientDTO,
  TrackDTO,
  RankedTrack,
  SessionAction,
} from "@/lib/types/smaran";
import { ACTION_WEIGHTS } from "@/lib/types/smaran";

// ─── Deterministic Reminiscence Bump Engine ───────────────────────────────
// Rubin et al. (1986): autobiographical memory peaks for ages 15–25.
export function computeEra(birthYear: number) {
  return { eraStart: birthYear + 15, eraEnd: birthYear + 25 };
}

// ─── Patient serializer (Prisma → DTO with computed fields) ───────────────
export async function serializePatient(id: string): Promise<PatientDTO | null> {
  const p = await db.patient.findUnique({
    where: { id },
    include: {
      milestones: { include: { photos: true }, orderBy: { year: "asc" } },
      mmseRecords: { orderBy: { date: "asc" } },
      physicianNotes: { orderBy: { date: "desc" } },
      vitalsSnapshots: { orderBy: { timestamp: "desc" } },
      sessionEvents: true,
      preferences: true,
    },
  });
  if (!p) return null;

  const { eraStart, eraEnd } = computeEra(p.birthYear);
  const totalListenSec = p.sessionEvents.reduce(
    (a, e) => a + (e.durationSec || 0),
    0
  );

  return {
    id: p.id,
    name: p.name,
    birthYear: p.birthYear,
    hometown: p.hometown,
    culture: p.culture,
    diagnosis: p.diagnosis,
    primaryLanguage: p.primaryLanguage,
    sundowningWindow: p.sundowningWindow,
    avatarColor: p.avatarColor,
    onsetYear: p.onsetYear,
    severity: p.severity,
    stage: p.stage,
    comorbidities: p.comorbidities,
    medications: p.medications,
    eraStart,
    eraEnd,
    totalListenSec,
    sessionCount: p.sessionEvents.length,
    preferences: p.preferences.map((pr) => ({
      id: pr.id,
      patientId: pr.patientId,
      trackId: pr.trackId,
      note: pr.note,
    })),
    milestones: p.milestones.map((m) => ({
      id: m.id,
      patientId: m.patientId,
      year: m.year,
      title: m.title,
      memoryDescription: m.memoryDescription,
      songTitle: m.songTitle,
      songArtist: m.songArtist,
      songYear: m.songYear,
      photos: m.photos.map((ph) => ({
        id: ph.id,
        url: ph.url,
        caption: ph.caption,
        year: ph.year,
        isArchival: ph.isArchival,
      })),
    })),
    mmseRecords: p.mmseRecords.map((r) => ({
      id: r.id,
      patientId: r.patientId,
      date: r.date.toISOString(),
      score: r.score,
      note: r.note,
    })),
    physicianNotes: p.physicianNotes.map((n) => ({
      id: n.id,
      patientId: n.patientId,
      date: n.date.toISOString(),
      author: n.author,
      content: n.content,
      source: n.source as "manual" | "ai-assist",
    })),
    vitalsSnapshots: p.vitalsSnapshots.map((v) => ({
      id: v.id,
      patientId: v.patientId,
      timestamp: v.timestamp.toISOString(),
      heartRate: v.heartRate,
      spo2: v.spo2,
      stressIndex: v.stressIndex,
      state: v.state as "agitation" | "baseline" | "deep-relaxation",
      note: v.note,
    })),
    sessionEvents: p.sessionEvents.map((e) => ({
      id: e.id,
      patientId: e.patientId,
      trackId: e.trackId,
      action: e.action as SessionAction,
      weight: e.weight,
      durationSec: e.durationSec,
      createdAt: e.createdAt.toISOString(),
    })),
  };
}

// ─── Implicit-Feedback Adaptive Ranking (Contextual Bandit Heuristics) ────
// Deterministic, explainable. No black-box model.
export async function rankTracksForPatient(
  patient: PatientDTO,
  targetBpm: number
): Promise<RankedTrack[]> {
  const allTracks = await db.track.findMany();
  const trackById = new Map(allTracks.map((t) => [t.id, t]));

  const moodAff = new Map<string, number>();
  const catAff = new Map<string, number>();
  for (const e of patient.sessionEvents) {
    const t = trackById.get(e.trackId);
    if (!t) continue;
    if (e.action === "replay" || e.action === "complete" || e.action === "zoom" || e.action === "dwell") {
      moodAff.set(t.moodTag, (moodAff.get(t.moodTag) ?? 0) + e.weight * 0.5);
      catAff.set(t.category, (catAff.get(t.category) ?? 0) + e.weight * 0.4);
    } else if (e.action === "skip") {
      moodAff.set(t.moodTag, (moodAff.get(t.moodTag) ?? 0) + e.weight * 0.4);
      catAff.set(t.category, (catAff.get(t.category) ?? 0) + e.weight * 0.3);
    }
  }

  const trackPref = new Map<string, number>();
  for (const e of patient.sessionEvents) {
    trackPref.set(e.trackId, (trackPref.get(e.trackId) ?? 0) + e.weight);
  }

  const preferred = new Set(patient.preferences.map((p) => p.trackId));

  const ranked: RankedTrack[] = allTracks.map((t) => {
    const dto: TrackDTO = {
      id: t.id,
      title: t.title,
      artist: t.artist,
      year: t.year,
      tempo: t.tempo,
      category: t.category,
      baseFrequency: t.baseFrequency,
      moodTag: t.moodTag,
      raga: t.raga,
      durationSec: t.durationSec,
    };

    const tp = Math.max(-6, Math.min(6, trackPref.get(t.id) ?? 0));
    let eraMatch = 0;
    const reasons: string[] = [];
    if (t.year >= patient.eraStart && t.year <= patient.eraEnd) {
      eraMatch = 3;
      reasons.push(`inside reminiscence window ${patient.eraStart}–${patient.eraEnd}`);
    } else if (Math.abs(t.year - patient.eraStart) <= 3 || Math.abs(t.year - patient.eraEnd) <= 3) {
      eraMatch = 1;
      reasons.push(`adjacent to reminiscence window`);
    } else {
      reasons.push(`outside reminiscence window (era ${patient.eraStart}–${patient.eraEnd})`);
    }
    const ma = moodAff.get(t.moodTag) ?? 0;
    const ca = catAff.get(t.category) ?? 0;
    const tempoFit = -Math.abs(t.tempo - targetBpm) * 0.08;
    const prefBoost = preferred.has(t.id) ? 3 : 0;

    const score = Math.round((tp + eraMatch + ma + ca + tempoFit + prefBoost) * 10) / 10;

    if (tp !== 0) reasons.push(`track feedback ${tp > 0 ? "+" : ""}${tp}`);
    if (ma !== 0) reasons.push(`mood "${t.moodTag}" affinity ${ma.toFixed(1)}`);
    if (ca !== 0) reasons.push(`category "${t.category}" affinity ${ca.toFixed(1)}`);
    reasons.push(`tempo ${t.tempo} BPM vs target ${targetBpm} (${tempoFit >= 0 ? "+" : ""}${tempoFit.toFixed(1)})`);
    if (prefBoost > 0) reasons.push(`caregiver-marked preferred at intake (+${prefBoost})`);

    return {
      ...dto,
      preferenceScore: score,
      rationale: reasons.join("; "),
    };
  });

  return ranked.sort((a, b) => b.preferenceScore - a.preferenceScore);
}

// ─── Record implicit feedback ─────────────────────────────────────────────
export async function recordFeedback(
  patientId: string,
  trackId: string,
  action: SessionAction,
  durationSec = 0
) {
  const weight = ACTION_WEIGHTS[action];
  const created = await db.sessionEvent.create({
    data: { patientId, trackId, action, weight, durationSec },
  });
  return created;
}
