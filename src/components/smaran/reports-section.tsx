"use client";

import { format, parseISO } from "date-fns";
import { FileDown, FileText, Clock, Music2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { PatientDTO } from "@/lib/types/smaran";

function fmtListen(sec: number) {
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m` : `${sec}s`;
}

export function ReportsSection({ patient }: { patient: PatientDTO }) {
  const notes = [...patient.physicianNotes].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl text-foreground">Reports</h2>
        <p className="text-sm text-muted-foreground">Printable clinical summary &amp; session records for {patient.name}.</p>
      </div>

      <Card className="glass glass-hover">
        <CardContent className="p-5 sm:p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="grid size-12 place-items-center rounded-xl bg-primary/15 text-primary"><FileText className="size-6" aria-hidden /></div>
            <div>
              <h3 className="font-display text-xl text-foreground">Monthly Clinical Summary</h3>
              <p className="text-sm text-muted-foreground">Patient profile, MMSE trajectory, vitals, session engagement, physician notes, consent &amp; doctor sign-off — printable / Save-as-PDF.</p>
            </div>
          </div>
          <Button size="lg" onClick={() => window.open(`/api/reports/monthly-pdf?patientId=${patient.id}`, "_blank", "noopener")} className="min-h-12 gap-2">
            <FileDown className="size-5" aria-hidden /> Open PDF report
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="glass"><CardContent className="p-4"><div className="flex items-center justify-between"><span className="text-xs uppercase tracking-wide text-muted-foreground">Total listen</span><Clock className="size-4 text-primary" aria-hidden /></div><p className="mt-2 font-display text-2xl">{fmtListen(patient.totalListenSec)}</p></CardContent></Card>
        <Card className="glass"><CardContent className="p-4"><div className="flex items-center justify-between"><span className="text-xs uppercase tracking-wide text-muted-foreground">Sessions</span><Music2 className="size-4 text-primary" aria-hidden /></div><p className="mt-2 font-display text-2xl">{patient.sessionCount}</p></CardContent></Card>
        <Card className="glass"><CardContent className="p-4"><div className="flex items-center justify-between"><span className="text-xs uppercase tracking-wide text-muted-foreground">Physician notes</span><FileText className="size-4 text-primary" aria-hidden /></div><p className="mt-2 font-display text-2xl">{notes.length}</p></CardContent></Card>
      </div>

      <Card className="glass">
        <CardHeader className="pb-2"><CardTitle className="font-display text-lg">Clinical observations</CardTitle></CardHeader>
        <CardContent>
          {notes.length > 0 ? (
            <ScrollArea className="max-h-80">
              <ul className="space-y-3">
                {notes.map((n) => (
                  <li key={n.id} className="rounded-xl bg-card/40 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{n.author}</span>
                      <Badge variant={n.source === "ai-assist" ? "default" : "secondary"} className="text-[10px]">{n.source === "ai-assist" ? "AI assist" : "Manual"}</Badge>
                    </div>
                    <time className="text-[10px] text-muted-foreground">{format(parseISO(n.date), "MMM d, yyyy · HH:mm")}</time>
                    <p className="mt-1.5 text-sm text-muted-foreground">{n.content}</p>
                  </li>
                ))}
              </ul>
            </ScrollArea>
          ) : <p className="py-8 text-center text-sm text-muted-foreground">No physician notes yet.</p>}
        </CardContent>
      </Card>
    </div>
  );
}
