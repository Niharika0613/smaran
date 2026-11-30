import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// POST /api/clinical/notes — add a physician clinical note
// body: { patientId, author, content, date?, source? }
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  if (!b || !b.patientId || !b.author || !b.content)
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  const created = await db.physicianNote.create({
    data: {
      patientId: String(b.patientId),
      author: String(b.author),
      content: String(b.content),
      date: b.date ? new Date(b.date) : new Date(),
      source: b.source === "ai-assist" ? "ai-assist" : "manual",
    },
  });

  return NextResponse.json({ ok: true, id: created.id });
}
