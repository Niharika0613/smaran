import { NextRequest, NextResponse } from "next/server";
import { getZai } from "@/lib/server/zai";
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// POST /api/ai/archival-image
// body: { prompt }  -> generates a vintage-style archival photograph
// Returns { url } of the saved image under /archival/generated/*.png
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  if (!b?.prompt || typeof b.prompt !== "string")
    return NextResponse.json({ error: "prompt required" }, { status: 400 });

  const basePrompt = String(b.prompt).slice(0, 400);
  const fullPrompt = `${basePrompt}, vintage black and white archival photograph, sepia toned, grainy film, period authentic, dignified, no text, no watermark`;

  try {
    const zai = await getZai();
    const resp = await zai.images.generations.create({
      prompt: fullPrompt,
      size: "1024x1024",
    });
    const base64 = resp.data[0]?.base64;
    if (!base64)
      return NextResponse.json({ error: "No image returned" }, { status: 502 });

    const dir = path.join(process.cwd(), "public", "archival", "generated");
    await fs.mkdir(dir, { recursive: true });
    const name = `${crypto.createHash("md5").update(fullPrompt).digest("hex").slice(0, 10)}.png`;
    const out = path.join(dir, name);
    await fs.writeFile(out, Buffer.from(base64, "base64"));

    return NextResponse.json({ url: `/archival/generated/${name}` });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Image generation failed" },
      { status: 500 }
    );
  }
}
