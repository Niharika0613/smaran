"use client";

import { motion } from "framer-motion";
import { format, parseISO } from "date-fns";
import {
  Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis,
} from "recharts";
import {
  Brain, Activity, FileDown, Stethoscope, Pill, Clock, TrendingUp, TrendingDown, Sparkles, FileText, ClipboardCheck,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useSmaranStore } from "@/lib/store/smaran-store";
import type { PatientDTO } from "@/lib/types/smaran";

function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]).join("").toUpperCase();
}
function fmtListen(sec: number) {
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m` : `${sec}s`;
}
function stageOf(score: number) {
  if (score >= 24) return { label: "No impairment", cls: "text-[var(--sage)]" };
  if (score >= 19) return { label: "Mild", cls: "text-[var(--gold)]" };
  if (score >= 10) return { label: "Moderate", cls: "text-[var(--coral)]" };
  return { label: "Severe", cls: "text-[var(--bordeaux)]" };
}

export function DoctorDashboard({ patient }: { patient: PatientDTO }) {
  const setSection = useSmaranStore((s) => s.setSection);

  const mmse = [...patient.mmseRecords].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const chartData = mmse.map((m) => ({ date: format(parseISO(m.date), "MMM yy"), score: m.score }));
  const latest = mmse[mmse.length - 1];
  const prev = mmse[mmse.length - 2];
  const delta = latest && prev ? latest.score - prev.score : 0;
  const st = latest ? stageOf(latest.score) : null;

  const vitals = [...patient.vitalsSnapshots].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 6)
    .reverse().map((v) => ({ t: format(parseISO(v.timestamp), "MMM d"), hr: v.heartRate, stress: v.stressIndex, state: v.state }));

  const notes = [...patient.physicianNotes].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 3);

  const clinicalStats = [
    { label: "MMSE", value: latest ? `${latest.score}/30` : "—", sub: st ? st.label : "no data", cls: st?.cls, icon: Brain },
    { label: "Sessions", value: String(patient.sessionCount), sub: fmtListen(patient.totalListenSec), icon: Clock },
    { label: "Autonomic", value: vitals[0] ? vitals[vitals.length - 1].state.replace("-", " ") : "—", sub: vitals[0] ? `HR ${vitals[vitals.length - 1].hr}` : "", icon: Activity },
    { label: "Onset", value: patient.onsetYear ? String(patient.onsetYear) : "—", sub: patient.severity ?? "", icon: Stethoscope },
  ];

  return (
    <div className="space-y-6">
      {/* Clinical header */}
      <Card className="glass overflow-hidden">
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row">
            <Avatar className="size-16 shrink-0 ring-1 ring-border sm:size-20" aria-hidden>
              <AvatarFallback className="font-display text-xl" style={{ backgroundColor: patient.avatarColor, color: "var(--paper)" }}>
                {initialsOf(patient.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="eyebrow">Clinical record</p>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 className="font-display text-3xl leading-tight text-foreground sm:text-4xl">{patient.name}</h1>
                <Badge variant="secondary" className="text-xs">{patient.diagnosis}</Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">b. {patient.birthYear} · {patient.hometown} · {patient.culture} · {patient.primaryLanguage}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <div className="flex items-center gap-2 text-xs"><Stethoscope className="size-3.5 text-primary" aria-hidden /><span className="text-muted-foreground">Severity:</span><span className="font-medium">{patient.severity ?? "—"}</span><span className="text-muted-foreground">· Stage:</span><span className="font-medium">{patient.stage ?? "—"}</span></div>
                <div className="flex items-center gap-2 text-xs"><Clock className="size-3.5 text-primary" aria-hidden /><span className="text-muted-foreground">Onset:</span><span className="font-medium">{patient.onsetYear ?? "—"}</span><span className="text-muted-foreground">· Sundowning:</span><span className="font-medium">{patient.sundowningWindow}</span></div>
                <div className="flex items-center gap-2 text-xs sm:col-span-2"><Pill className="size-3.5 text-primary" aria-hidden /><span className="text-muted-foreground">Meds:</span><span className="font-medium">{patient.medications ?? "—"}</span></div>
                <div className="flex items-center gap-2 text-xs sm:col-span-2"><FileText className="size-3.5 text-primary" aria-hidden /><span className="text-muted-foreground">Comorbidities:</span><span className="font-medium">{patient.comorbidities ?? "—"}</span></div>
              </div>
            </div>
            <Button size="lg" onClick={() => window.open(`/api/reports/monthly-pdf?patientId=${patient.id}`, "_blank", "noopener")} className="min-h-12 gap-2 self-start">
              <FileDown className="size-5" aria-hidden /> Monthly PDF
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Clinical stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {clinicalStats.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="glass h-full"><CardContent className="p-4">
              <div className="flex items-center justify-between"><span className="eyebrow">{s.label}</span><s.icon className="size-4 text-primary" aria-hidden /></div>
              <p className={cn("mt-2 font-display text-2xl nums capitalize", s.cls)}>{s.value}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{s.sub}</p>
            </CardContent></Card>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* MMSE trajectory with stage thresholds */}
        <Card className="glass lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="font-display text-lg flex items-center gap-2"><Brain className="size-4 text-primary" aria-hidden /> MMSE trajectory</CardTitle>
              <div className="flex items-center gap-2">
                {delta !== 0 && (
                  <Badge variant="outline" className={cn("text-[10px]", delta > 0 ? "text-[var(--sage)]" : "text-[var(--bordeaux)]")}>
                    {delta > 0 ? <TrendingUp className="size-3 mr-1" aria-hidden /> : <TrendingDown className="size-3 mr-1" aria-hidden />}
                    {delta > 0 ? "+" : ""}{delta}
                  </Badge>
                )}
                <Badge variant="outline" className="text-[10px]">/30</Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="docMmse" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--bordeaux)" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="var(--bordeaux)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 30]} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} width={32} />
                  <RTooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--popover-foreground)" }} />
                  <ReferenceLine y={24} stroke="var(--sage)" strokeDasharray="4 4" label={{ value: "Mild (24)", fill: "var(--sage)", fontSize: 10 }} />
                  <ReferenceLine y={18} stroke="var(--coral)" strokeDasharray="4 4" label={{ value: "Moderate (18)", fill: "var(--coral)", fontSize: 10 }} />
                  <Area type="monotone" dataKey="score" stroke="var(--bordeaux)" strokeWidth={2.5} fill="url(#docMmse)" dot={{ fill: "var(--bordeaux)", r: 3 }} />
                </AreaChart>
              </ResponsiveContainer>
            ) : <p className="py-12 text-center text-sm text-muted-foreground">No MMSE assessments recorded.</p>}
          </CardContent>
        </Card>

        {/* Vitals timeline */}
        <Card className="glass">
          <CardHeader className="pb-2"><CardTitle className="font-display text-lg flex items-center gap-2"><Activity className="size-4 text-primary" aria-hidden /> Vitals trend</CardTitle></CardHeader>
          <CardContent>
            {vitals.length > 0 ? (
              <ResponsiveContainer width="100%" height={160}>
                <LineChart data={vitals} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="t" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[40, 120]} tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} width={28} />
                  <RTooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--popover-foreground)" }} />
                  <Line type="monotone" dataKey="hr" stroke="var(--bordeaux)" strokeWidth={2} dot={{ fill: "var(--bordeaux)", r: 2 }} name="Heart rate" />
                </LineChart>
              </ResponsiveContainer>
            ) : <p className="py-8 text-center text-sm text-muted-foreground">No vitals recorded.</p>}
            <p className="mt-2 text-[10px] text-muted-foreground">Simulated telemetry · Phase-2 BLE wearables</p>
          </CardContent>
        </Card>
      </div>

      {/* Notes + pending review */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="glass lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="font-display text-lg flex items-center gap-2"><FileText className="size-4 text-primary" aria-hidden /> Recent observations</CardTitle>
              <Button variant="ghost" size="sm" className="min-h-9 gap-1 text-primary" onClick={() => setSection("clinical")}>Open notes <Sparkles className="size-3.5" aria-hidden /></Button>
            </div>
          </CardHeader>
          <CardContent>
            {notes.length > 0 ? (
              <ScrollArea className="max-h-64">
                <ul className="space-y-3">
                  {notes.map((n) => (
                    <li key={n.id} className="rounded-xl border border-border bg-card/40 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{n.author}</span>
                        <Badge variant={n.source === "ai-assist" ? "default" : "secondary"} className="text-[10px]">{n.source === "ai-assist" ? "AI assist" : "Manual"}</Badge>
                      </div>
                      <time className="text-[10px] text-muted-foreground">{format(parseISO(n.date), "MMM d, yyyy · HH:mm")}</time>
                      <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{n.content}</p>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            ) : <p className="py-8 text-center text-sm text-muted-foreground">No physician notes yet.</p>}
          </CardContent>
        </Card>

        {/* Pending review */}
        <Card className="glass">
          <CardHeader className="pb-2"><CardTitle className="font-display text-lg flex items-center gap-2"><ClipboardCheck className="size-4 text-primary" aria-hidden /> Review</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">Confirm the latest clinical state and sign off, or upload a fresh report for AI comparison.</p>
            <Button variant="outline" className="w-full justify-start min-h-11 gap-2" onClick={() => setSection("clinical")}>
              <Sparkles className="size-4 text-primary" aria-hidden /> Add MMSE / note
            </Button>
            <Button variant="outline" className="w-full justify-start min-h-11 gap-2" onClick={() => setSection("reports")}>
              <FileDown className="size-4 text-primary" aria-hidden /> Generate monthly PDF
            </Button>
            <div className="grad-line my-1" />
            <p className="text-[10px] text-muted-foreground">Explainable, deterministic decision support — no black-box. Caregiver-proxy consent on file.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
