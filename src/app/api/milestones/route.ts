import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// POST /api/milestones — caregiver attaches a new memory (photo + story) to a patient
// body: { patientId, year, title, memoryDescription, songTitle?, songArtist?, songYear?, photos?: [{url,caption,year}] }
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  if (!b || !b.patientId || !b.title || !b.year)
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  const created = await db.milestone.create({
    data: {
      patientId: String(b.patientId),
      year: Number(b.year),
      title: String(b.title),
      memoryDescription: String(b.memoryDescription ?? ""),
      songTitle: b.songTitle ? String(b.songTitle) : null,
      songArtist: b.songArtist ? String(b.songArtist) : null,
      songYear: b.songYear ? Number(b.songYear) : null,
      photos: {
        create: Array.isArray(b.photos)
          ? b.photos.map((p: { url?: string; caption?: string; year?: number }) => ({
              url: String(p.url ?? "/archival/placeholder.jpg"),
              caption: String(p.caption ?? ""),
              year: Number(p.year ?? b.year),
              isArchival: true,
            }))
          : [],
      },
    },
    include: { photos: true },
  });

  return NextResponse.json({ ok: true, milestone: created });
}
