import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// GET /api/tracks — the full real-song library, for intake preference selection.
// Optional ?eraStart=&eraEnd= filters to a reminiscence window.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const eraStart = Number(url.searchParams.get("eraStart") || "0");
  const eraEnd = Number(url.searchParams.get("eraEnd") || "9999");

  const tracks = await db.track.findMany({ orderBy: { year: "asc" } });
  const out = tracks
    .filter((t) => t.year >= eraStart && t.year <= eraEnd)
    .map((t) => ({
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
    }));
  return NextResponse.json({ tracks: out });
}
