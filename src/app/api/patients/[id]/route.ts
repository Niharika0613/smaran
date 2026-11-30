import { NextResponse } from "next/server";
import { serializePatient } from "@/lib/server/care-engine";

export const dynamic = "force-dynamic";

// GET /api/patients/[id] — full patient with all relations + computed fields
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const patient = await serializePatient(id);
  if (!patient)
    return NextResponse.json({ error: "Patient not found" }, { status: 404 });
  return NextResponse.json({ patient });
}
