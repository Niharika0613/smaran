import { NextRequest } from "next/server";
import { getZai } from "@/lib/server/zai";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// POST /api/ai/story-tts
// body: { text }
// Returns audio/wav — a calm narration of a memory story for low-vision patients.
// TTS API limit: 1024 chars/request.
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  if (!b?.text || typeof b.text !== "string")
    return new Response(JSON.stringify({ error: "text required" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });

  // Clean + cap input to the 1024-char API limit.
  const cleaned = String(b.text).replace(/\s+/g, " ").trim();
  const input = cleaned.length > 1020 ? cleaned.slice(0, 1020) + "…" : cleaned;

  try {
    const zai = await getZai();
    // "xiaochen" = steady/professional; speed 0.92 for a calm, unhurried read.
    const resp = await zai.audio.tts.create({
      input,
      voice: "xiaochen",
      speed: 0.92,
      response_format: "wav",
      stream: false,
    });
    const arrayBuffer = await resp.arrayBuffer();
    const buffer = Buffer.from(new Uint8Array(arrayBuffer));
    return new Response(buffer, {
      status: 200,
      headers: {
        "content-type": "audio/wav",
        "content-length": buffer.length.toString(),
        "cache-control": "no-cache",
      },
    });
  } catch (e) {
    return new Response(
      JSON.stringify({
        error: e instanceof Error ? e.message : "TTS failed",
      }),
      { status: 500, headers: { "content-type": "application/json" } }
    );
  }
}
