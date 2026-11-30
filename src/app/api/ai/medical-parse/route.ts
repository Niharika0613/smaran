import { NextRequest, NextResponse } from "next/server";
import { getZai } from "@/lib/server/zai";

export const dynamic = "force-dynamic";
export const maxDuration = 40;

interface ParsedReport {
  onsetYear: number | null;
  durationYears: number | null;
  severity: string | null;
  stage: string | null;
  mmse: number | null;
  comorbidities: string[];
  medications: string[];
  notes: string;
}

// POST /api/ai/medical-parse
// body: { imageDataUrl }  (a data: URL of a photographed/scanned medical report)
// Returns structured clinical context extracted by VLM, for caregiver review.
// This is assistive extraction — the caregiver MUST review before filing.
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null);
  if (!b?.imageDataUrl || typeof b.imageDataUrl !== "string")
    return NextResponse.json(
      { error: "imageDataUrl (data URL) required" },
      { status: 400 }
    );

  const dataUrl = String(b.imageDataUrl);
  if (!dataUrl.startsWith("data:image/"))
    return NextResponse.json(
      { error: "Only image data URLs are supported (photograph or screenshot of the report)" },
      { status: 400 }
    );

  const prompt = `You are a clinical document assistant for a dementia-care platform.
Analyse this medical report image and extract structured data as STRICT JSON only (no prose, no markdown fences).
Schema:
{
  "onsetYear": number | null,          // year symptoms / disease first noted
  "durationYears": number | null,      // how long the condition has persisted
  "severity": "Mild" | "Moderate" | "Severe" | null,
  "stage": "Early" | "Middle" | "Late" | null,
  "mmse": number | null,               // Mini-Mental State Examination score /30 if present
  "comorbidities": [string],           // other conditions
  "medications": [string],
  "notes": string                       // one-line summary of key findings
}
If a field is not present in the image, use null or an empty array. Do not invent values.`;

  try {
    const zai = await getZai();
    const resp = await zai.chat.completions.createVision({
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        },
      ],
      thinking: { type: "disabled" },
    });
    const raw = resp.choices[0]?.message?.content?.trim() ?? "";
    // Strip markdown fences if present
    const jsonStr = raw.replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim();
    let parsed: ParsedReport;
    try {
      parsed = JSON.parse(jsonStr);
    } catch {
      // If JSON parse fails, return the raw text as notes so the caregiver isn't blocked.
      return NextResponse.json({
        onsetYear: null,
        durationYears: null,
        severity: null,
        stage: null,
        mmse: null,
        comorbidities: [],
        medications: [],
        notes: raw.slice(0, 500) || "Could not parse structured data — please review and fill manually.",
        _raw: true,
      });
    }
    return NextResponse.json(parsed);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Medical report parsing failed" },
      { status: 500 }
    );
  }
}
