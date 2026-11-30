"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { format, parseISO } from "date-fns";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis,
} from "recharts";
import {
  Brain, Clock, HeartPulse, Activity, Sun, FileDown, Sparkles, DoorOpen, Music2, TrendingUp, TrendingDown,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useSmaranStore, type Role } from "@/lib/store/smaran-store";
import type { PatientDTO, TrackDTO } from "@/lib/types/smaran";

function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]).join("").toUpperCase();
}
function fmtListen(sec: number) {
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m` : `${sec}s`;
}

export function Dashboard({ patient, role }: { patient: PatientDTO; role: Role }) {
  const enterAsPatient = useSmaranStore((s) => s.enterAsPatient);
  const enterIntake = useSmaranStore((s) => s.enterIntake);
  const setSection = useSmaranStore((s) => s.setSection);

  const { data: tracks } = useQuery<TrackDTO[]>({
    queryKey: ["tracks-all"],
    queryFn: async () => (await (await fetch("/api/tracks")).json()).tracks,
  });
  const trackTitle = new Map((tracks ?? []).map((t) => [t.id, t.title]));

  const mmse = [...patient.mmseRecords].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const chartData = mmse.map((m) => ({ date: format(parseISO(m.date), "MMM yy"), score: m.score }));
  const latest = mmse[mmse.length - 1];
  const prev = mmse[mmse.length - 2];
  const delta = latest && prev ? latest.score - prev.score : 0;

  const vitals = patient.vitalsSnapshots[0];
  const moodColor = vitals?.state === "agitation" ? "var(--coral)" : vitals?.state === "deep-relaxation" ? "var(--plum)" : vitals?.state === "baseline" ? "var(--sage)" : "var(--bordeaux)";

  // top tracks by feedback
  const agg = new Map<string, number>();
  for (const e of patient.sessionEvents) agg.set(e.trackId, (agg.get(e.trackId) ?? 0) + e.weight);
  const topTracks = [...agg.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const stats = [
    { label: "MMSE", value: latest ? `${latest.score}/30` : "—", icon: Brain, sub: delta !== 0 ? `${delta > 0 ? "+" : ""}${delta} vs last` : "baseline", trend: delta >= 0 },
    { label: "Listen time", value: fmtListen(patient.totalListenSec), icon: Clock, sub: `${patient.sessionCount} sessions`, trend: true },
    { label: "Mood state", value: vitals ? vitals.state.replace("-", " ") : "—", icon: HeartPulse, sub: vitals ? `HR ${vitals.heartRate}` : "", trend: vitals?.state !== "agitation" },
    { label: "Era", value: `${patient.eraStart}–${patient.eraEnd}`, icon: Sun, sub: "reminiscence", trend: true },
  ];

  return (
    <div className="space-y-6">
      {/* Hero patient card */}
      <Card className="glass glass-hover overflow-hidden">
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <Avatar className="size-20 shrink-0 ring-2 ring-primary/30" aria-hidden>
              <AvatarFallback className="font-display text-2xl" style={{ backgroundColor: patient.avatarColor, color: "oklch(0.98 0.01 85)" }}>
                {initialsOf(patient.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 className="font-display text-3xl leading-tight text-foreground sm:text-4xl">{patient.name}</h1>
                <Badge variant="secondary" className="text-xs">{patient.diagnosis}</Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                b. {patient.birthYear} · {patient.hometown} · {patient.culture} · {patient.primaryLanguage}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
                  <Sun className="size-3" aria-hidden /> Sundowning {patient.sundowningWindow}
                </span>
                {patient.severity && <Badge variant="outline" className="text-xs">Severity: {patient.severity}</Badge>}
                {patient.stage && <Badge variant="outline" className="text-xs">Stage: {patient.stage}</Badge>}
                {patient.onsetYear && <Badge variant="outline" className="text-xs">Onset {patient.onsetYear}</Badge>}
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:items-end">
              <Button size="lg" onClick={() => enterAsPatient(patient.id)} className="min-h-12 gap-2 text-base">
                <DoorOpen className="size-5" aria-hidden /> Start session
              </Button>
              <Button variant="outline" size="sm" onClick={() => window.open(`/api/reports/monthly-pdf?patientId=${patient.id}`, "_blank", "noopener")} className="min-h-10 gap-2">
                <FileDown className="size-4" aria-hidden /> Monthly PDF
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
            <Card className="glass glass-hover h-full">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wide text-muted-foreground">{s.label}</span>
                  <s.icon className="size-4 text-primary" aria-hidden />
                </div>
                <p className="mt-2 font-display text-2xl capitalize text-foreground">{s.value}</p>
                <p className={cn("mt-0.5 text-xs", s.trend ? "text-[var(--sage)]" : "text-[var(--bordeaux)]")}>{s.sub}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* MMSE trend */}
        <Card className="glass lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="font-display text-lg flex items-center gap-2"><Brain className="size-4 text-primary" aria-hidden /> Cognitive trajectory</CardTitle>
              <Badge variant="outline" className="text-[10px]">MMSE /30</Badge>
            </div>
          </CardHeader>
          <CardContent>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="mmseFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--bordeaux)" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="var(--bordeaux)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 30]} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} width={32} />
                  <RTooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--popover-foreground)" }} />
                  <Area type="monotone" dataKey="score" stroke="var(--bordeaux)" strokeWidth={2.5} fill="url(#mmseFill)" dot={{ fill: "var(--bordeaux)", r: 3 }} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-12 text-center text-sm text-muted-foreground">No MMSE records yet.</p>
            )}
            {delta !== 0 && (
              <p className={cn("mt-2 flex items-center gap-1 text-xs", delta > 0 ? "text-[var(--sage)]" : "text-[var(--bordeaux)]")}>
                {delta > 0 ? <TrendingUp className="size-3" aria-hidden /> : <TrendingDown className="size-3" aria-hidden />}
                {delta > 0 ? "Improving" : "Declining"} by {Math.abs(delta)} point{Math.abs(delta) === 1 ? "" : "s"} since last assessment
              </p>
            )}
          </CardContent>
        </Card>

        {/* Vitals + mood */}
        <Card className="glass">
          <CardHeader className="pb-2"><CardTitle className="font-display text-lg flex items-center gap-2"><Activity className="size-4 text-primary" aria-hidden /> Latest vitals</CardTitle></CardHeader>
          <CardContent>
            {vitals ? (
              <div className="flex items-center gap-4">
                <div className="mood-orb size-16 shrink-0" style={{ ["--orb-c" as string]: moodColor }} aria-hidden />
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between gap-4"><span className="text-muted-foreground">Heart rate</span><span className="font-medium">{vitals.heartRate} BPM</span></div>
                  <div className="flex justify-between gap-4"><span className="text-muted-foreground">SpO₂</span><span className="font-medium">{vitals.spo2}%</span></div>
                  <div className="flex justify-between gap-4"><span className="text-muted-foreground">Stress index</span><span className="font-medium">{vitals.stressIndex}</span></div>
                </div>
              </div>
            ) : <p className="py-8 text-center text-sm text-muted-foreground">No vitals recorded.</p>}
            <p className="mt-3 text-[10px] text-muted-foreground">Simulated synthetic telemetry · Phase-2: BLE wearables</p>
          </CardContent>
        </Card>
      </div>

      {/* Top tracks + quick actions */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="glass lg:col-span-2">
          <CardHeader className="pb-2"><CardTitle className="font-display text-lg flex items-center gap-2"><Music2 className="size-4 text-primary" aria-hidden /> Top engaging tracks</CardTitle></CardHeader>
          <CardContent>
            {topTracks.length > 0 ? (
              <ScrollArea className="max-h-64">
                <ul className="space-y-2">
                  {topTracks.map(([id, w], i) => (
                    <li key={id} className="flex items-center gap-3 rounded-xl bg-card/40 px-3 py-2">
                      <span className="font-display text-lg text-muted-foreground w-5 text-center">{i + 1}</span>
                      <span className="flex-1 truncate text-sm">{trackTitle.get(id) ?? "Unknown track"}</span>
                      <Badge variant={w >= 0 ? "default" : "secondary"} className={cn("text-[10px]", w >= 0 ? "bg-[var(--sage)] text-white" : "bg-[var(--bordeaux)] text-white")}>
                        {w > 0 ? "+" : ""}{w}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            ) : <p className="py-8 text-center text-sm text-muted-foreground">No session feedback yet — start a session in the Lounge.</p>}
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="pb-2"><CardTitle className="font-display text-lg">Quick actions</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <Button variant="outline" className="w-full justify-start min-h-11 gap-2" onClick={() => setSection("clinical")}>
              <Sparkles className="size-4 text-primary" aria-hidden /> Open clinical detail
            </Button>
            <Button variant="outline" className="w-full justify-start min-h-11 gap-2" onClick={() => setSection("memories")}>
              <Music2 className="size-4 text-primary" aria-hidden /> View memories
            </Button>
            <Button variant="outline" className="w-full justify-start min-h-11 gap-2" onClick={() => setSection("reports")}>
              <FileDown className="size-4 text-primary" aria-hidden /> Download report
            </Button>
            {role === "caregiver" && (
              <Button variant="outline" className="w-full justify-start min-h-11 gap-2" onClick={enterIntake}>
                <DoorOpen className="size-4 text-primary" aria-hidden /> Register new patient
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
