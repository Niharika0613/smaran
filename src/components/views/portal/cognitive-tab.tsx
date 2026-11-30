"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, Plus } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { MmseRecordDTO, PatientDTO } from "@/lib/types/smaran";

interface CognitiveTabProps {
  patient: PatientDTO;
}

function severity(score: number): {
  label: string;
  variant: "default" | "secondary" | "outline";
  className?: string;
} {
  if (score >= 24)
    return { label: "Normal / mild", variant: "outline", className: "text-emerald-700" };
  if (score >= 18)
    return { label: "Mild impairment", variant: "secondary", className: "text-amber-700" };
  return { label: "Moderate+ impairment", variant: "default", className: "bg-destructive/90 text-white" };
}

function StatTile({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card px-4 py-3">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 font-display text-2xl leading-none text-foreground">
        {value}
      </div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: { date: string; score: number; note?: string | null } }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-md">
      <div className="font-medium text-popover-foreground">{p.date}</div>
      <div className="mt-0.5 text-foreground">
        Score: <strong>{p.score}/30</strong>
      </div>
      {p.note && (
        <div className="mt-0.5 max-w-[16rem] text-muted-foreground">
          {p.note}
        </div>
      )}
    </div>
  );
}

export function CognitiveTab({ patient }: CognitiveTabProps) {
  const qc = useQueryClient();
  const [scoreInput, setScoreInput] = useState("");
  const [dateInput, setDateInput] = useState("");
  const [noteInput, setNoteInput] = useState("");

  const records = useMemo(() => {
    return [...patient.mmseRecords].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }, [patient.mmseRecords]);

  const data = useMemo(
    () =>
      records.map((r: MmseRecordDTO) => ({
        date: format(parseISO(r.date), "MMM yy"),
        score: r.score,
        note: r.note,
        rawDate: r.date,
      })),
    [records]
  );

  const stats = useMemo(() => {
    if (records.length === 0) {
      return { latest: null, min: null, max: null, delta: null };
    }
    const scores = records.map((r) => r.score);
    const latest = records[records.length - 1].score;
    const min = Math.min(...scores);
    const max = Math.max(...scores);
    const delta = latest - records[0].score;
    return { latest, min, max, delta };
  }, [records]);

  const mmseMutation = useMutation({
    mutationFn: async () => {
      const score = Number(scoreInput);
      if (Number.isNaN(score) || score < 0 || score > 30) {
        throw new Error("Score must be between 0 and 30");
      }
      const res = await fetch("/api/clinical/mmse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: patient.id,
          score,
          date: dateInput ? new Date(dateInput).toISOString() : undefined,
          note: noteInput.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "Failed to record MMSE score");
      }
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["patient", patient.id] });
      qc.invalidateQueries({ queryKey: ["patients"] });
      toast.success("MMSE score recorded");
      setScoreInput("");
      setDateInput("");
      setNoteInput("");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mmseMutation.mutate();
  };

  return (
    <section aria-label="Cognitive trajectory" className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Activity className="size-4 text-primary" aria-hidden="true" />
              <CardTitle className="font-display text-lg">
                MMSE Trajectory
              </CardTitle>
              <Badge variant="outline" className="ml-1">
                {records.length} record{records.length === 1 ? "" : "s"}
              </Badge>
            </div>
            <CardDescription>
              Mini-Mental State Examination (0–30). Reference lines: y=24
              (normal/mild threshold), y=18 (moderate threshold).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {records.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                No MMSE scores recorded yet. Use the form below to add the
                first assessment.
              </div>
            ) : (
              <>
                <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <StatTile
                    label="Latest"
                    value={`${stats.latest}/30`}
                    sub={
                      stats.latest != null
                        ? severity(stats.latest).label
                        : undefined
                    }
                  />
                  <StatTile label="Min" value={`${stats.min}/30`} />
                  <StatTile label="Max" value={`${stats.max}/30`} />
                  <StatTile
                    label="Delta"
                    value={`${stats.delta != null && stats.delta > 0 ? "+" : ""}${stats.delta}`}
                    sub="first → latest"
                  />
                </div>

                <div className="h-72 w-full" aria-label="MMSE score over time">
                  <ResponsiveContainer width="100%" height="100%">
                    {records.length >= 2 ? (
                      <AreaChart
                        data={data}
                        margin={{ top: 10, right: 16, left: -8, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="mmseFill"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="oklch(0.6 0.135 52)"
                              stopOpacity={0.32}
                            />
                            <stop
                              offset="100%"
                              stopColor="oklch(0.6 0.135 52)"
                              stopOpacity={0.02}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="oklch(0.9 0.015 80)"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="date"
                          tick={{
                            fill: "oklch(0.52 0.02 55)",
                            fontSize: 11,
                          }}
                          tickLine={false}
                          axisLine={{
                            stroke: "oklch(0.9 0.015 80)",
                          }}
                        />
                        <YAxis
                          domain={[0, 30]}
                          ticks={[0, 6, 12, 18, 24, 30]}
                          tick={{
                            fill: "oklch(0.52 0.02 55)",
                            fontSize: 11,
                          }}
                          tickLine={false}
                          axisLine={{
                            stroke: "oklch(0.9 0.015 80)",
                          }}
                        />
                        <RTooltip content={<ChartTooltip />} />
                        <ReferenceLine
                          y={24}
                          stroke="oklch(0.55 0.1 145)"
                          strokeDasharray="4 4"
                          label={{
                            value: "Mild 24",
                            position: "insideTopRight",
                            fill: "oklch(0.55 0.1 145)",
                            fontSize: 10,
                          }}
                        />
                        <ReferenceLine
                          y={18}
                          stroke="oklch(0.65 0.16 65)"
                          strokeDasharray="4 4"
                          label={{
                            value: "Moderate 18",
                            position: "insideBottomRight",
                            fill: "oklch(0.65 0.16 65)",
                            fontSize: 10,
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="score"
                          stroke="oklch(0.6 0.135 52)"
                          strokeWidth={2}
                          fill="url(#mmseFill)"
                          dot={{
                            r: 3,
                            fill: "oklch(0.6 0.135 52)",
                            stroke: "oklch(0.98 0.01 85)",
                            strokeWidth: 1.5,
                          }}
                          activeDot={{ r: 5 }}
                          isAnimationActive={false}
                        />
                      </AreaChart>
                    ) : (
                      <LineChart
                        data={data}
                        margin={{ top: 10, right: 16, left: -8, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="oklch(0.9 0.015 80)"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="date"
                          tick={{
                            fill: "oklch(0.52 0.02 55)",
                            fontSize: 11,
                          }}
                          tickLine={false}
                          axisLine={{
                            stroke: "oklch(0.9 0.015 80)",
                          }}
                        />
                        <YAxis
                          domain={[0, 30]}
                          ticks={[0, 6, 12, 18, 24, 30]}
                          tick={{
                            fill: "oklch(0.52 0.02 55)",
                            fontSize: 11,
                          }}
                          tickLine={false}
                          axisLine={{
                            stroke: "oklch(0.9 0.015 80)",
                          }}
                        />
                        <RTooltip content={<ChartTooltip />} />
                        <ReferenceLine y={24} stroke="oklch(0.55 0.1 145)" strokeDasharray="4 4" />
                        <ReferenceLine y={18} stroke="oklch(0.65 0.16 65)" strokeDasharray="4 4" />
                        <Line
                          type="monotone"
                          dataKey="score"
                          stroke="oklch(0.6 0.135 52)"
                          strokeWidth={2}
                          dot={{
                            r: 4,
                            fill: "oklch(0.6 0.135 52)",
                            stroke: "oklch(0.98 0.01 85)",
                            strokeWidth: 1.5,
                          }}
                          isAnimationActive={false}
                        />
                      </LineChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.08 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg">
              Record MMSE Assessment
            </CardTitle>
            <CardDescription>
              Add a new Mini-Mental State Examination score for {patient.name}.
              Deterministic, timestamped audit entry.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2"
              aria-label="Add MMSE score form"
            >
              <div className="space-y-1.5">
                <Label htmlFor="mmse-score">Score (0–30)</Label>
                <Input
                  id="mmse-score"
                  type="number"
                  min={0}
                  max={30}
                  step={1}
                  inputMode="numeric"
                  placeholder="e.g. 22"
                  value={scoreInput}
                  onChange={(e) => setScoreInput(e.target.value)}
                  required
                  aria-required="true"
                  aria-describedby="mmse-score-help"
                />
                <p
                  id="mmse-score-help"
                  className="text-[11px] text-muted-foreground"
                >
                  Integer 0–30. 24+ normal/mild, 18–23 mild, &lt;18 moderate.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mmse-date">Date assessed</Label>
                <Input
                  id="mmse-date"
                  type="date"
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  max={format(new Date(), "yyyy-MM-dd")}
                />
                <p className="text-[11px] text-muted-foreground">
                  Defaults to today if left blank.
                </p>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="mmse-note">Clinical note (optional)</Label>
                <Textarea
                  id="mmse-note"
                  rows={3}
                  placeholder="Observations, sub-score breakdown, environmental context…"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2 flex items-center justify-between gap-3">
                <p className="text-[11px] text-muted-foreground">
                  Saved to patient record {patient.id}.
                </p>
                <Button
                  type="submit"
                  className={cn("min-h-11 px-5")}
                  disabled={mmseMutation.isPending}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  {mmseMutation.isPending
                    ? "Saving…"
                    : "Record MMSE Score"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>

      {records.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg">
              Assessment History
            </CardTitle>
            <CardDescription>
              Audit trail — newest first.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {[...records].reverse().map((r, idx) => {
                const sev = severity(r.score);
                return (
                  <li key={r.id}>
                    {idx > 0 && <Separator className="mb-3" />}
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-3">
                        <span className="font-display text-xl text-foreground">
                          {r.score}/30
                        </span>
                        <Badge
                          variant={sev.variant}
                          className={cn(sev.className)}
                        >
                          {sev.label}
                        </Badge>
                      </div>
                      <time
                        dateTime={r.date}
                        className="text-xs text-muted-foreground"
                      >
                        {format(parseISO(r.date), "MMM d, yyyy")}
                      </time>
                    </div>
                    {r.note && (
                      <p className="mt-1.5 text-sm text-muted-foreground">
                        {r.note}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}
    </section>
  );
}
