import { NextRequest, NextResponse } from "next/server";
import { recordFeedback } from "@/lib/server/care-engine";
import type { SessionAction } from "@/lib/types/smaran";

export const dynamic = "force-dynamic";

// POST /api/sessions/feedback
// body: { patientId, trackId, action, durationSec? }
// Implicit-feedback adaptive ranking — patient never fills a form.
const VALID: SessionAction[] = ["skip", "replay", "complete", "zoom", "dwell"];

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || !body.patientId || !body.trackId || !body.action)
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  const action = String(body.action) as SessionAction;
  if (!VALID.includes(action))
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });

  const durationSec = Number(body.durationSec ?? 0) || 0;
  const created = await recordFeedback(
    String(body.patientId),
    String(body.trackId),
    action,
    durationSec
  );

  return NextResponse.json({ ok: true, id: created.id, weight: created.weight });
}
