import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// POST /api/clinical/mmse — add a Mini-Mental State Examination score
// body: { patientId, score, date?, note? }
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  if (!b || !b.patientId || b.score == null)
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  const score = Number(b.score);
  if (Number.isNaN(score) || score < 0 || score > 30)
    return NextResponse.json({ error: "Score must be 0–30" }, { status: 400 });

  const created = await db.mmseRecord.create({
    data: {
      patientId: String(b.patientId),
      score,
      date: b.date ? new Date(b.date) : new Date(),
      note: b.note ? String(b.note) : null,
    },
  });

  return NextResponse.json({ ok: true, id: created.id });
}
