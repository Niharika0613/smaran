import { NextRequest, NextResponse } from "next/server";
import { getZai } from "@/lib/server/zai";
import { promises as fs } from "fs";
import path from "path";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

// POST /api/ai/photo-caption
// body: { photoUrl }  (e.g. "/archival/ima-parade-1965.png" or a remote URL)
// Returns an accessible caption + suggested memory tag for the photo.
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  if (!b?.photoUrl)
    return NextResponse.json({ error: "photoUrl required" }, { status: 400 });

  const url = String(b.photoUrl);
  let imageUrl = url;

  // For local /archival/* paths, read from public/ and encode as base64 data URL
  // (the VLM skill recommends base64 over raw URLs for reliability).
  if (url.startsWith("/")) {
    try {
      const abs = path.join(process.cwd(), "public", url);
      const buf = await fs.readFile(abs);
      const ext = path.extname(url).toLowerCase();
      const mime = MIME[ext] ?? "image/png";
      imageUrl = `data:${mime};base64,${buf.toString("base64")}`;
    } catch {
      return NextResponse.json(
        { error: "Photo file not found on server" },
        { status: 404 }
      );
    }
  }

  const prompt = `You are an accessibility + memory-tagging assistant for a dementia reminiscence platform.
Describe this archival family photograph in one concise sentence (max ~22 words) suitable as an alt-text caption for a low-vision listener.
Then on a new line write "TAGS:" followed by 2-4 comma-separated tags (e.g. people, place, era, mood).
Do not speculate beyond what is visible. Keep it warm and dignified.`;

  try {
    const zai = await getZai();
    const resp = await zai.chat.completions.createVision({
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: imageUrl } },
          ],
        },
      ],
      thinking: { type: "disabled" },
    });
    const content = resp.choices[0]?.message?.content?.trim();
    if (!content)
      return NextResponse.json({ error: "AI returned no caption" }, { status: 502 });

    const [captionLine, tagsLine] = content.split(/\n/);
    const tags = (tagsLine ?? "")
      .replace(/^TAGS:?\s*/i, "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    return NextResponse.json({
      caption: captionLine?.trim() || content,
      tags,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Vision analysis failed" },
      { status: 500 }
    );
  }
}
