import { NextRequest, NextResponse } from "next/server";
import { serializePatient } from "@/lib/server/care-engine";
import { getZai } from "@/lib/server/zai";

export const dynamic = "force-dynamic";
// Allow up to ~25s for LLM generation
export const maxDuration = 30;

// POST /api/ai/physician-note
// body: { patientId }
// Returns an AI-assisted DRAFT physician note grounded in real session telemetry.
// The caregiver MUST review/edit before saving (source: "ai-assist").
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  if (!b?.patientId)
    return NextResponse.json({ error: "patientId required" }, { status: 400 });

  const patient = await serializePatient(String(b.patientId));
  if (!patient)
    return NextResponse.json({ error: "Patient not found" }, { status: 404 });

  // Build a deterministic, grounded context from real records.
  const mmse = patient.mmseRecords;
  const mmseTrend = mmse.length
    ? `${mmse[0].score}/${30} (${new Date(mmse[0].date).toLocaleDateString()}) → ${mmse[mmse.length - 1].score}/${30} (${new Date(mmse[mmse.length - 1].date).toLocaleDateString()}), ${mmse.length} assessments`
    : "no MMSE records";
  const latestVitals = patient.vitalsSnapshots[0];
  const vitalsLine = latestVitals
    ? `latest: HR ${latestVitals.heartRate}, SpO2 ${latestVitals.spo2}%, stress ${latestVitals.stressIndex} (${latestVitals.state})`
    : "no vitals snapshots";
  const topEvents = patient.sessionEvents
    .map((e) => `${e.action}(${e.weight})`)
    .slice(0, 12)
    .join(", ");
  const listenH = Math.floor(patient.totalListenSec / 3600);
  const listenM = Math.round((patient.totalListenSec % 3600) / 60);
  const milestones = patient.milestones
    .map((m) => `${m.year} ${m.title} (song: ${m.songTitle ?? "—"})`)
    .join("; ");

  const context = `PATIENT: ${patient.name}, born ${patient.birthYear}, ${patient.culture}, ${patient.hometown}.
DIAGNOSIS: ${patient.diagnosis}. Primary language: ${patient.primaryLanguage}.
SUNDOWNING WINDOW: ${patient.sundowningWindow}.
REMINISCENCE ERA (age 15-25): ${patient.eraStart}-${patient.eraEnd}.
MMSE TRAJECTORY: ${mmseTrend}.
VITALS: ${vitalsLine}.
SESSION ENGAGEMENT: ${patient.sessionCount} sessions, total listen ${listenH}h ${listenM}m. Recent feedback: ${topEvents || "none"}.
ANCHORED MEMORIES: ${milestones || "none"}.`;

  const system = `You are a clinical documentation assistant for Smaran, a non-pharmacological reminiscence-therapy platform for dementia care.
Draft a concise (3-5 sentence) physician progress note for the consulting neurologist's monthly audit, grounded ONLY in the provided patient telemetry.
Cover: (1) cognitive trajectory observation from MMSE, (2) sundowning/agitation response per vitals, (3) reminiscence-session engagement, (4) one cautious, non-prescriptive recommendation.
Rules: Do NOT invent scores, dates, or numbers beyond the data given. Do NOT prescribe medication. Use a neutral clinical tone. End the note with the exact line: "Drafted by Smaran AI Assist — caregiver-reviewed before filing."`;

  try {
    const zai = await getZai();
    const completion = await zai.chat.completions.create({
      messages: [
        { role: "assistant", content: system },
        { role: "user", content: context },
      ],
      thinking: { type: "disabled" },
    });
    const note = completion.choices[0]?.message?.content?.trim();
    if (!note)
      return NextResponse.json(
        { error: "AI returned an empty draft" },
        { status: 502 }
      );
    return NextResponse.json({
      note,
      author: "Smaran AI Assist (draft)",
      source: "ai-assist",
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "AI generation failed" },
      { status: 500 }
    );
  }
}
