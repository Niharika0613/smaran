import { NextRequest, NextResponse } from "next/server";
import { serializePatient, rankTracksForPatient } from "@/lib/server/care-engine";

export const dynamic = "force-dynamic";

// GET /api/patients/[id]/tracks?targetBpm=60&limit=8
// Returns era-filtered + adaptively ranked tracks (explainable).
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const targetBpm = Number(req.nextUrl.searchParams.get("targetBpm") ?? "60");
  const limit = Number(req.nextUrl.searchParams.get("limit") ?? "12");

  const patient = await serializePatient(id);
  if (!patient)
    return NextResponse.json({ error: "Patient not found" }, { status: 404 });

  const ranked = await rankTracksForPatient(patient, targetBpm);
  return NextResponse.json({
    era: { start: patient.eraStart, end: patient.eraEnd },
    targetBpm,
    tracks: ranked.slice(0, limit),
  });
}
