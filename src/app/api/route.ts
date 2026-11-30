import { NextResponse } from "next/server";
import path from "path";
import fs from "fs";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const cwd = process.cwd();
  const dbPath = path.resolve(cwd, "db", "custom.db");
  const exists = fs.existsSync(dbPath);
  let patientCount = null;
  let dbError = null;

  try {
    const patients = await db.patient.findMany({ take: 3 });
    patientCount = patients.length;
  } catch (err: any) {
    dbError = err.message;
  }

  return NextResponse.json({
    cwd,
    dbPath,
    exists,
    envDatabaseUrl: process.env.DATABASE_URL || null,
    patientCount,
    dbError,
  });
}
