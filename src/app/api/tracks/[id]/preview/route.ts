import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

// GET /api/tracks/[id]/preview
// Resolves a 30-second legal preview URL for a track via the iTunes Search API
// (free, no key, previews are Apple-provided and legal to play). The result is
// cached on the track row so subsequent loads are instant.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const track = await db.track.findUnique({ where: { id } });
  if (!track)
    return NextResponse.json({ error: "Track not found" }, { status: 404 });

  // Serve cached preview if present.
  if (track.previewUrl)
    return NextResponse.json({
      previewUrl: track.previewUrl,
      title: track.title,
      artist: track.artist,
      cached: true,
    });

  // Otherwise search iTunes (country=IN for the Indian catalog).
  const term = encodeURIComponent(`${track.title} ${track.artist}`.trim());
  try {
    const res = await fetch(
      `https://itunes.apple.com/search?term=${term}&entity=song&limit=5&country=IN`,
      { headers: { Accept: "application/json" } }
    );
    if (!res.ok) {
      return NextResponse.json(
        { previewUrl: null, reason: "Search service unavailable" },
        { status: 200 }
      );
    }
    const json = (await res.json()) as {
      results?: { previewUrl?: string; trackName?: string; artistName?: string }[];
    };
    const hit = json.results?.find((r) => !!r.previewUrl);

    if (hit?.previewUrl) {
      // Cache for next time.
      await db.track.update({
        where: { id },
        data: { previewUrl: hit.previewUrl },
      });
      return NextResponse.json({
        previewUrl: hit.previewUrl,
        title: hit.trackName ?? track.title,
        artist: hit.artistName ?? track.artist,
        cached: false,
      });
    }
    // No preview available — caller falls back to the synth bed.
    return NextResponse.json({ previewUrl: null, reason: "No preview found" });
  } catch (e) {
    return NextResponse.json(
      {
        previewUrl: null,
        reason: e instanceof Error ? e.message : "Preview resolution failed",
      },
      { status: 200 }
    );
  }
}
