"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { format, parseISO } from "date-fns";
import {
  Sun, DoorOpen, Images, Sparkles, FileDown, HeartPulse, Clock, Music2, Plus, UserPlus, CalendarClock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useSmaranStore } from "@/lib/store/smaran-store";
import type { PatientDTO, TrackDTO, SessionEventDTO } from "@/lib/types/smaran";

function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]).join("").toUpperCase();
}
function fmtListen(sec: number) {
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m` : `${sec}s`;
}
const ACTION_LABEL: Record<string, string> = {
  skip: "Skipped", replay: "Replayed", complete: "Listened fully", zoom: "Zoomed a photo", dwell: "Lingered on",
};

export function CaregiverDashboard({ patient }: { patient: PatientDTO }) {
  const enterAsPatient = useSmaranStore((s) => s.enterAsPatient);
  const enterIntake = useSmaranStore((s) => s.enterIntake);
  const setSection = useSmaranStore((s) => s.setSection);

  const { data: tracks } = useQuery<TrackDTO[]>({
    queryKey: ["tracks-all"],
    queryFn: async () => (await (await fetch("/api/tracks")).json()).tracks,
  });
  const trackTitle = new Map((tracks ?? []).map((t) => [t.id, t.title]));

  const vitals = patient.vitalsSnapshots[0];
  const moodColor = vitals?.state === "agitation" ? "var(--coral)" : vitals?.state === "deep-relaxation" ? "var(--plum)" : vitals?.state === "baseline" ? "var(--sage)" : "var(--bordeaux)";

  // recent sessions (caregiver operational view)
  const recent = [...patient.sessionEvents]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6) as SessionEventDTO[];

  // sundowning start time
  const sundownStart = patient.sundowningWindow?.split("-")[0]?.trim() ?? "—";

  return (
    <div className="space-y-6">
      {/* Hero — operational */}
      <Card className="glass overflow-hidden">
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <Avatar className="size-20 shrink-0 ring-1 ring-border" aria-hidden>
              <AvatarFallback className="font-display text-2xl" style={{ backgroundColor: patient.avatarColor, color: "var(--paper)" }}>
                {initialsOf(patient.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="eyebrow">Today, for</p>
              <h1 className="font-display text-3xl leading-tight text-foreground sm:text-4xl">{patient.name}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{patient.diagnosis} · era {patient.eraStart}–{patient.eraEnd}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
                  <Sun className="size-3" aria-hidden /> Sundowning {patient.sundowningWindow}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarClock className="size-3" aria-hidden /> Evening calm begins around {sundownStart}
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:items-end">
              <Button size="lg" onClick={() => enterAsPatient(patient.id)} className="min-h-12 gap-2 text-base">
                <DoorOpen className="size-5" aria-hidden /> Start session
              </Button>
              <Button variant="outline" size="sm" onClick={() => setSection("memories")} className="min-h-10 gap-2">
                <Images className="size-4" aria-hidden /> Add a memory
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Mood / last vitals */}
        <Card className="glass">
          <CardHeader className="pb-2"><CardTitle className="font-display text-lg flex items-center gap-2"><HeartPulse className="size-4 text-primary" aria-hidden /> Last mood</CardTitle></CardHeader>
          <CardContent>
            {vitals ? (
              <div className="flex items-center gap-4">
                <div className="mood-orb size-14 shrink-0" style={{ ["--orb-c" as string]: moodColor }} aria-hidden />
                <div className="space-y-1 text-sm">
                  <p className="font-medium capitalize">{vitals.state.replace("-", " ")}</p>
                  <p className="text-xs text-muted-foreground">HR {vitals.heartRate} · stress {vitals.stressIndex}</p>
                </div>
              </div>
            ) : <p className="py-6 text-center text-sm text-muted-foreground">No mood reading yet.</p>}
            <p className="mt-3 text-[10px] text-muted-foreground">Start a session to lift agitation toward calm.</p>
          </CardContent>
        </Card>

        {/* Listening summary */}
        <Card className="glass">
          <CardHeader className="pb-2"><CardTitle className="font-display text-lg flex items-center gap-2"><Clock className="size-4 text-primary" aria-hidden /> Listening</CardTitle></CardHeader>
          <CardContent>
            <p className="font-display text-3xl nums">{fmtListen(patient.totalListenSec)}</p>
            <p className="text-xs text-muted-foreground">{patient.sessionCount} session{patient.sessionCount === 1 ? "" : "s"} · {patient.milestones.length} memories</p>
            <Button variant="ghost" size="sm" className="mt-2 min-h-9 gap-1 px-0 text-primary" onClick={() => enterAsPatient(patient.id)}>
              Begin evening calm <DoorOpen className="size-3.5" aria-hidden />
            </Button>
          </CardContent>
        </Card>

        {/* Quick actions */}
        <Card className="glass">
          <CardHeader className="pb-2"><CardTitle className="font-display text-lg">Quick actions</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <Button variant="outline" className="w-full justify-start min-h-11 gap-2" onClick={() => setSection("memories")}>
              <Images className="size-4 text-primary" aria-hidden /> Manage memories &amp; photos
            </Button>
            <Button variant="outline" className="w-full justify-start min-h-11 gap-2" onClick={() => setSection("clinical")}>
              <Sparkles className="size-4 text-primary" aria-hidden /> Draft a note with AI
            </Button>
            <Button variant="outline" className="w-full justify-start min-h-11 gap-2" onClick={() => setSection("reports")}>
              <FileDown className="size-4 text-primary" aria-hidden /> Download report
            </Button>
            <Button variant="outline" className="w-full justify-start min-h-11 gap-2" onClick={enterIntake}>
              <UserPlus className="size-4 text-primary" aria-hidden /> Register a new patient
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recent activity */}
      <Card className="glass">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="font-display text-lg flex items-center gap-2"><Music2 className="size-4 text-primary" aria-hidden /> Recent listening</CardTitle>
            <Badge variant="outline" className="text-[10px]">{recent.length} events</Badge>
          </div>
        </CardHeader>
        <CardContent>
          {recent.length > 0 ? (
            <ScrollArea className="max-h-72">
              <ul className="space-y-2">
                {recent.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 rounded-xl border border-border bg-card/40 px-3 py-2">
                    <span className={cn("size-2 rounded-full shrink-0", e.weight >= 0 ? "bg-[var(--sage)]" : "bg-[var(--bordeaux)]")} aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">{trackTitle.get(e.trackId) ?? "Unknown track"}</p>
                      <p className="text-[10px] text-muted-foreground">{format(parseISO(e.createdAt), "MMM d, h:mm a")}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">{ACTION_LABEL[e.action] ?? e.action}</span>
                  </li>
                ))}
              </ul>
            </ScrollArea>
          ) : (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <p className="text-sm text-muted-foreground">No sessions yet — start the first evening calm.</p>
              <Button onClick={() => enterAsPatient(patient.id)} className="min-h-11 gap-2"><DoorOpen className="size-4" aria-hidden /> Start session</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
