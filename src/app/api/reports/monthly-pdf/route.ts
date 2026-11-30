import { NextRequest } from "next/server";
import { serializePatient } from "@/lib/server/care-engine";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const esc = (s: unknown) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// GET /api/reports/monthly-pdf?patientId=...
// Returns a print-optimized HTML clinical summary. Open in a new tab; the
// browser's print dialog lets the neurologist Save as PDF.
export async function GET(req: NextRequest) {
  const patientId = req.nextUrl.searchParams.get("patientId");
  if (!patientId)
    return new Response("patientId required", { status: 400 });

  const patient = await serializePatient(patientId);
  if (!patient) return new Response("Patient not found", { status: 404 });

  const allTracks = await db.track.findMany();
  const trackTitle = new Map(allTracks.map((t) => [t.id, t.title]));

  // top tracks by feedback weight
  const agg = new Map<string, number>();
  for (const e of patient.sessionEvents)
    agg.set(e.trackId, (agg.get(e.trackId) ?? 0) + e.weight);
  const topTracks = [...agg.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, w]) => ({ title: trackTitle.get(id) ?? id, weight: w }));

  const mmse = patient.mmseRecords;
  const latestMmse = mmse[mmse.length - 1];
  const minMmse = mmse.length ? Math.min(...mmse.map((m) => m.score)) : null;
  const maxMmse = mmse.length ? Math.max(...mmse.map((m) => m.score)) : null;
  const listenH = Math.floor(patient.totalListenSec / 3600);
  const listenM = Math.round((patient.totalListenSec % 3600) / 60);

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"/>
<title>Smaran Clinical Summary — ${esc(patient.name)}</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body { font: 12px/1.55 "Helvetica Neue", Arial, sans-serif; color: #1a1410; margin: 0; }
  .hdr { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid #b0723a; padding-bottom: 10px; }
  .brand { font-family: Georgia, serif; font-size: 22px; font-weight: 700; color: #5a3a1a; }
  .brand small { font-size: 13px; color: #8a6a4a; font-weight: 400; }
  .meta { text-align: right; font-size: 10px; color: #6a5a4a; }
  h1 { font-family: Georgia, serif; font-size: 17px; margin: 18px 0 2px; color: #3a2810; }
  h2 { font-family: Georgia, serif; font-size: 13px; margin: 18px 0 6px; color: #7a4a1a; border-bottom: 1px solid #d9c4a8; padding-bottom: 3px; text-transform: uppercase; letter-spacing: .04em; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 24px; }
  .kv { font-size: 11px; }
  .kv b { color: #3a2810; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 4px; }
  th, td { text-align: left; padding: 4px 6px; border-bottom: 1px solid #ece0d0; }
  th { background: #f6ede0; color: #5a3a1a; font-weight: 600; }
  .pill { display: inline-block; padding: 1px 7px; border-radius: 9px; font-size: 10px; background: #f0e2ce; color: #5a3a1a; }
  .warn { background: #f4d9c8; color: #8a3a1a; }
  .stat { display: inline-block; margin-right: 18px; font-size: 11px; }
  .stat b { font-size: 16px; color: #7a4a1a; }
  .note { font-size: 11px; margin: 4px 0; padding: 6px 8px; background: #faf5ee; border-left: 3px solid #c9a36a; }
  .note.ai { border-left-color: #b0723a; }
  .sign { margin-top: 26px; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
  .sigline { border-top: 1px solid #5a3a1a; padding-top: 4px; font-size: 10px; color: #5a3a1a; }
  .disclaimer { margin-top: 18px; font-size: 9.5px; color: #6a5a4a; border-top: 1px solid #d9c4a8; padding-top: 8px; }
  .disclaimer b { color: #3a2810; }
  @media print { .noprint { display: none; } }
  .noprint { position: fixed; right: 14px; bottom: 14px; background: #7a4a1a; color: #fff; border: none; padding: 9px 14px; border-radius: 8px; font-size: 12px; cursor: pointer; }
</style></head><body>
<button class="noprint" onclick="window.print()">Save as PDF</button>
<div class="hdr">
  <div class="brand">Smaran <small>स्मरण</small><br/><small>Explainable Memory-Care Platform</small></div>
  <div class="meta">Monthly Clinical Summary<br/>Generated ${esc(
    new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
  )}<br/>Patient ID: ${esc(patient.id.slice(0, 8))}</div>
</div>

<h1>${esc(patient.name)} — Clinical Progress Summary</h1>
<div class="grid">
  <div class="kv"><b>Birth year:</b> ${esc(patient.birthYear)}</div>
  <div class="kv"><b>Hometown:</b> ${esc(patient.hometown)}</div>
  <div class="kv"><b>Culture / Language:</b> ${esc(patient.culture)} / ${esc(patient.primaryLanguage)}</div>
  <div class="kv"><b>Diagnosis:</b> ${esc(patient.diagnosis)}</div>
  <div class="kv"><b>Sundowning window:</b> <span class="pill warn">${esc(patient.sundowningWindow)}</span></div>
  <div class="kv"><b>Reminiscence era (age 15–25):</b> ${esc(patient.eraStart)}–${esc(patient.eraEnd)}</div>
</div>

<h2>Cognitive Trajectory (MMSE /30)</h2>
<div>
  <span class="stat">Latest <b>${esc(latestMmse?.score ?? "—")}/30</b></span>
  <span class="stat">Range <b>${esc(minMmse ?? "—")}–${esc(maxMmse ?? "—")}</b></span>
  <span class="stat">Assessments <b>${esc(mmse.length)}</b></span>
</div>
<table>
  <tr><th>Date</th><th>Score</th><th>Note</th></tr>
  ${mmse
    .map(
      (m) =>
        `<tr><td>${esc(fmtDate(m.date))}</td><td>${esc(m.score)}/30</td><td>${esc(m.note ?? "")}</td></tr>`
    )
    .join("")}
</table>

<h2>Autonomic Telemetry (simulated, geriatric baselines)</h2>
<table>
  <tr><th>Timestamp</th><th>State</th><th>HR</th><th>SpO₂</th><th>Stress</th><th>Note</th></tr>
  ${patient.vitalsSnapshots
    .slice(0, 6)
    .map(
      (v) =>
        `<tr><td>${esc(fmtDate(v.timestamp))}</td><td><span class="pill ${
          v.state === "agitation" ? "warn" : ""
        }">${esc(v.state)}</span></td><td>${esc(v.heartRate)}</td><td>${esc(
          v.spo2
        )}%</td><td>${esc(v.stressIndex)}</td><td>${esc(v.note ?? "")}</td></tr>`
    )
    .join("")}
</table>
<p style="font-size:9.5px;color:#6a5a4a;margin-top:4px;">Simulated synthetic telemetry. Phase-2 roadmap: BLE wearable integration (Apple Watch / Empatica).</p>

<h2>Session Engagement</h2>
<div>
  <span class="stat">Total listen <b>${esc(listenH)}h ${esc(listenM)}m</b></span>
  <span class="stat">Sessions <b>${esc(patient.sessionCount)}</b></span>
</div>
<table>
  <tr><th>Track</th><th>Feedback weight</th></tr>
  ${topTracks
    .map(
      (t) =>
        `<tr><td>${esc(t.title)}</td><td>${esc(t.weight > 0 ? "+" : "")}${esc(
          t.weight
        )}</td></tr>`
    )
    .join("") || '<tr><td colspan="2">No session data</td></tr>'}
</table>

<h2>Clinical Observations</h2>
${patient.physicianNotes
  .map(
    (n) =>
      `<div class="note ${
        n.source === "ai-assist" ? "ai" : ""
      }"><b>${esc(fmtDate(n.date))} — ${esc(n.author)}</b> ${
        n.source === "ai-assist" ? '<span class="pill">AI-assist draft</span>' : ""
      }<br/>${esc(n.content)}</div>`
  )
  .join("") || '<p style="font-size:11px;color:#6a5a4a;">No physician notes on record.</p>'}

<h2>Caregiver-Proxy Consent</h2>
<p style="font-size:11px;">Account setup, milestone uploads, and session monitoring are performed by the family member / hospital staff. The patient did not independently consent; proxy consent is recorded per the Smaran ethics model.</p>

<div class="sign">
  <div class="sigline">Consulting Neurologist — signature & date</div>
  <div class="sigline">Caregiver — signature & date</div>
</div>

<div class="disclaimer">
  <b>Medical Disclaimer.</b> Smaran is an assistive, non-pharmacological supportive platform designed for autobiographical music reminiscence and caregiver support. It is <b>not</b> a clinical diagnostic system or medical treatment. Decisions about pharmacological intervention remain the sole responsibility of the treating physician. This summary is generated from deterministic, explainable session records.
</div>

<script>window.addEventListener('load',()=>setTimeout(()=>window.print(),400));</script>
</body></html>`;

  return new Response(html, {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
