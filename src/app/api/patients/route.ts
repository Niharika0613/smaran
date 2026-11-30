import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { computeEra, serializePatient } from "@/lib/server/care-engine";

export const dynamic = "force-dynamic";

// GET /api/patients — lightweight roster for switcher + landing demo logins
export async function GET() {
  try {
    const patients = await db.patient.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { milestones: true, sessionEvents: true } },
        mmseRecords: { orderBy: { date: "desc" }, take: 1 },
      },
    });

    const summary = patients.map((p) => {
      const { eraStart, eraEnd } = computeEra(p.birthYear);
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
        eraStart,
        eraEnd,
        milestoneCount: p._count.milestones,
        sessionCount: p._count.sessionEvents,
        latestMmse: p.mmseRecords[0]?.score ?? null,
        severity: p.severity,
        stage: p.stage,
      };
    });

    return NextResponse.json({ patients: summary });
  } catch (err: any) {
    console.error("GET /api/patients error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to fetch patients", stack: err?.stack },
      { status: 500 }
    );
  }
}

// POST /api/patients — caregiver intake: create a patient with clinical context,
// song preferences, and milestones (with photos) in one call.
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  if (!b || !b.name || !b.birthYear)
    return NextResponse.json({ error: "name and birthYear required" }, { status: 400 });

  const created = await db.patient.create({
    data: {
      name: String(b.name),
      birthYear: Number(b.birthYear),
      hometown: String(b.hometown ?? ""),
      culture: String(b.culture ?? ""),
      diagnosis: String(b.diagnosis ?? "Under assessment"),
      primaryLanguage: String(b.primaryLanguage ?? ""),
      sundowningWindow: String(b.sundowningWindow ?? ""),
      avatarColor: String(b.avatarColor ?? "#b08968"),
      onsetYear: b.onsetYear ? Number(b.onsetYear) : null,
      severity: b.severity ? String(b.severity) : null,
      stage: b.stage ? String(b.stage) : null,
      comorbidities: b.comorbidities ? String(b.comorbidities) : null,
      medications: b.medications ? String(b.medications) : null,
      // song preferences captured at intake
      preferences: Array.isArray(b.preferences)
        ? {
            create: b.preferences
              .filter((p: { trackId?: string; note?: string }) => !!p.trackId)
              .map((p: { trackId?: string; note?: string }) => ({
                trackId: String(p.trackId),
                note: p.note ? String(p.note) : null,
              })),
          }
        : undefined,
      // milestones with photos
      milestones: Array.isArray(b.milestones)
        ? {
            create: b.milestones.map((m: Record<string, unknown>) => ({
              year: Number(m.year),
              title: String(m.title ?? ""),
              memoryDescription: String(m.memoryDescription ?? ""),
              songTitle: m.songTitle ? String(m.songTitle) : null,
              songArtist: m.songArtist ? String(m.songArtist) : null,
              songYear: m.songYear ? Number(m.songYear) : null,
              photos: {
                create: Array.isArray(m.photos)
                  ? m.photos
                      .map((ph: Record<string, unknown>) => ({
                        url: String(ph.url ?? "/archival/placeholder.png"),
                        caption: String(ph.caption ?? ""),
                        year: Number(ph.year ?? m.year),
                        isArchival: true,
                      }))
                  : [],
              },
            })),
          }
        : undefined,
    },
  });

  const patient = await serializePatient(created.id);
  return NextResponse.json({ ok: true, patient });
}
