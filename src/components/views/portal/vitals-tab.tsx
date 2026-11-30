"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { format, parseISO } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import {
  HeartPulse,
  Activity,
  Wind,
  TrendingUp,
  Clock,
  ListMusic,
  Gauge,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useSmaranStore } from "@/lib/store/smaran-store";
import { cn } from "@/lib/utils";
import type { PatientDTO, SessionEventDTO, VitalsSnapshotDTO } from "@/lib/types/smaran";

interface VitalsTabProps {
  patient: PatientDTO;
}

interface TrackMapItem {
  id: string;
  title: string;
  artist: string;
  year: number;
}

interface Preset {
  key: "agitation" | "baseline" | "deep-relaxation";
  label: string;
  targetBpm: number;
  hr: number;
  spo2: number;
  stress: number;
  description: string;
  accent: string;
}

const PRESETS: Preset[] = [
  {
    key: "agitation",
    label: "Agitation Spike",
    targetBpm: 108,
    hr: 108,
    spo2: 95,
    stress: 78,
    description:
      "Sundowning agitation. Elevated HR, autonomic arousal, narrowed attention.",
    accent: "oklch(0.65 0.16 65)",
  },
  {
    key: "baseline",
    label: "Baseline",
    targetBpm: 74,
    hr: 74,
    spo2: 97,
    stress: 40,
    description:
      "Geriatric resting baseline. Stable for cue-mediated reminiscence.",
    accent: "oklch(0.55 0.1 145)",
  },
  {
    key: "deep-relaxation",
    label: "Deep Relaxation",
    targetBpm: 64,
    hr: 64,
    spo2: 98,
    stress: 18,
    description:
      "Post-iso-principle state. Parasympathetic dominant — ideal deceleration target.",
    accent: "oklch(0.7 0.12 90)",
  },
];

function formatListenTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function ReadoutTile({
  icon: Icon,
  label,
  value,
  unit,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  unit?: string;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card px-4 py-3">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-wide text-muted-foreground">
        <Icon className="size-3.5" aria-hidden="true" />
        {label}
      </div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className="font-display text-3xl leading-none text-foreground">
          {value}
        </span>
        {unit && (
          <span className="text-xs text-muted-foreground">{unit}</span>
        )}
      </div>
      {hint && (
        <div className="mt-1 text-[11px] text-muted-foreground">{hint}</div>
      )}
    </div>
  );
}

function stateBadge(state: VitalsSnapshotDTO["state"]) {
  switch (state) {
    case "agitation":
      return (
        <Badge className="bg-amber-600 text-white">
          Agitation
        </Badge>
      );
    case "baseline":
      return (
        <Badge variant="outline" className="text-emerald-700">
          Baseline
        </Badge>
      );
    case "deep-relaxation":
      return (
        <Badge className="bg-emerald-700 text-white">
          Deep Relaxation
        </Badge>
      );
    default:
      return <Badge variant="secondary">{state}</Badge>;
  }
}

export function VitalsTab({ patient }: VitalsTabProps) {
  const targetBpm = useSmaranStore((s) => s.targetBpm);
  const setTargetBpm = useSmaranStore((s) => s.setTargetBpm);

  // Fetch tracks (high limit) to map trackId → title for the feedback list.
  const { data: tracksMap } = useQuery<TrackMapItem[]>({
    queryKey: ["tracks-map", patient.id, targetBpm],
    queryFn: async () => {
      const res = await fetch(
        `/api/patients/${patient.id}/tracks?targetBpm=${targetBpm}&limit=1000`
      );
      if (!res.ok) throw new Error("Failed to load tracks");
      const json = (await res.json()) as { tracks: TrackMapItem[] };
      return json.tracks;
    },
    staleTime: 30_000,
  });

  const topTracks = useMemo(() => {
    const agg = new Map<string, number>();
    for (const e of patient.sessionEvents as SessionEventDTO[]) {
      agg.set(e.trackId, (agg.get(e.trackId) ?? 0) + e.weight);
    }
    const entries = Array.from(agg.entries())
      .map(([trackId, weight]) => ({
        trackId,
        weight,
        title: tracksMap?.find((t) => t.id === trackId)?.title ?? null,
        artist: tracksMap?.find((t) => t.id === trackId)?.artist ?? null,
      }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 5);
    return entries;
  }, [patient.sessionEvents, tracksMap]);

  const vitals = (patient.vitalsSnapshots ?? []) as VitalsSnapshotDTO[];

  // Determine which preset (if any) is currently "active" by matching targetBpm.
  const activePreset = PRESETS.find((p) => p.targetBpm === targetBpm) ?? null;

  const applyPreset = (preset: Preset) => {
    setTargetBpm(preset.targetBpm);
  };

  return (
    <section aria-label="Vitals and sessions" className="space-y-6">
      {/* ── Interactive Vitals Simulator ──────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Gauge className="size-4 text-primary" aria-hidden="true" />
              <CardTitle className="font-display text-lg">
                Interactive Vitals Simulator
              </CardTitle>
            </div>
            <CardDescription>
              Choose a clinical scenario to set the iso-principle deceleration
              target. The Patient Lounge will ramp the procedural audio toward
              this BPM.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {PRESETS.map((p) => {
                const isActive = activePreset?.key === p.key;
                return (
                  <Button
                    key={p.key}
                    type="button"
                    variant={isActive ? "default" : "outline"}
                    onClick={() => applyPreset(p)}
                    aria-pressed={isActive}
                    aria-label={`Apply ${p.label} preset — target ${p.targetBpm} BPM`}
                    className={cn(
                      "min-h-14 flex-col items-start gap-1 px-4 py-3 text-left",
                      isActive && "ring-2 ring-ring ring-offset-2 ring-offset-background"
                    )}
                    style={
                      isActive
                        ? {
                            backgroundColor: p.accent,
                            color: "oklch(0.18 0.02 45)",
                            borderColor: "transparent",
                          }
                        : undefined
                    }
                  >
                    <span className="text-sm font-semibold">{p.label}</span>
                    <span
                      className={cn(
                        "text-[11px]",
                        isActive ? "text-foreground/80" : "text-muted-foreground"
                      )}
                    >
                      HR {p.hr} · SpO₂ {p.spo2}% · Stress {p.stress}
                    </span>
                  </Button>
                );
              })}
            </div>

            {activePreset && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="rounded-lg border border-border bg-secondary/40 p-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <ReadoutTile
                      icon={HeartPulse}
                      label="Heart Rate"
                      value={`${activePreset.hr}`}
                      unit="BPM"
                      hint={
                        activePreset.hr > 100
                          ? "Tachycardic for geriatric"
                          : activePreset.hr < 60
                          ? "Bradycardic / parasympathetic"
                          : "Within geriatric resting range"
                      }
                    />
                    <ReadoutTile
                      icon={Wind}
                      label="SpO₂"
                      value={`${activePreset.spo2}`}
                      unit="%"
                      hint={
                        activePreset.spo2 >= 97
                          ? "Well-oxygenated"
                          : "Borderline — monitor"
                      }
                    />
                    <ReadoutTile
                      icon={TrendingUp}
                      label="Stress Index"
                      value={`${activePreset.stress}`}
                      unit="/100"
                      hint="Autonomic arousal proxy"
                    />
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">
                    {activePreset.description}
                  </p>
                </div>
              </motion.div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-dashed border-border bg-card px-4 py-3">
              <div className="flex items-center gap-2">
                <span
                  className="live-pulse size-2.5 rounded-full bg-primary"
                  aria-hidden="true"
                />
                <span className="text-sm text-foreground">
                  Lounge iso-target:{" "}
                  <strong className="font-display text-base">
                    {targetBpm}
                  </strong>{" "}
                  BPM
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground">
                Procedural audio engine will decelerate from current state
                toward this BPM over the session envelope.
              </span>
            </div>

            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Simulated synthetic telemetry (geriatric baselines). Phase-2
              roadmap: BLE wearable integration (Apple Watch / Empatica) for
              continuous, consented physiological streaming.
            </p>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Session Stats ────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.06 }}
      >
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <ListMusic className="size-4 text-primary" aria-hidden="true" />
              <CardTitle className="font-display text-lg">
                Session Engagement
              </CardTitle>
            </div>
            <CardDescription>
              Aggregate listening behaviour across the patient's lounge
              sessions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <ReadoutTile
                icon={Clock}
                label="Total Listen Time"
                value={formatListenTime(patient.totalListenSec)}
                hint={`${patient.totalListenSec.toLocaleString()} seconds`}
              />
              <ReadoutTile
                icon={Activity}
                label="Session Events"
                value={`${patient.sessionCount}`}
                hint="Across all tracks"
              />
              <ReadoutTile
                icon={Gauge}
                label="Iso Target"
                value={`${targetBpm}`}
                unit="BPM"
                hint="Currently set by clinician"
              />
            </div>

            <div>
              <h3 className="mb-2 text-sm font-medium text-foreground">
                Top tracks by implicit feedback
              </h3>
              {topTracks.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
                  No session feedback recorded yet.
                </div>
              ) : (
                <ol className="space-y-2" aria-label="Top tracks by feedback weight">
                  {topTracks.map((t, idx) => (
                    <li
                      key={t.trackId}
                      className="flex items-center justify-between gap-3 rounded-md border border-border bg-card px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="font-display text-lg text-muted-foreground">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-foreground">
                            {t.title ?? (
                              <span className="text-muted-foreground italic">
                                Track loading…
                              </span>
                            )}
                          </div>
                          {t.artist && (
                            <div className="truncate text-xs text-muted-foreground">
                              {t.artist}
                            </div>
                          )}
                        </div>
                      </div>
                      <Badge
                        variant={t.weight >= 0 ? "default" : "destructive"}
                        className={
                          t.weight >= 0
                            ? "bg-emerald-700 text-white"
                            : undefined
                        }
                      >
                        weight {t.weight >= 0 ? "+" : ""}
                        {t.weight}
                      </Badge>
                    </li>
                  ))}
                </ol>
              )}
              <p className="mt-2 text-[11px] text-muted-foreground">
                Weights: skip −1, replay/complete +2, photo-zoom/dwell +3.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Latest Vitals Snapshots ──────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.12 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg">
              Vitals Snapshot Log
            </CardTitle>
            <CardDescription>
              Timestamped autonomic telemetry — newest first.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {vitals.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
                No vitals snapshots recorded yet.
              </div>
            ) : (
              <ul className="space-y-3" aria-label="Vitals snapshots">
                {vitals.map((v, idx) => (
                  <li key={v.id}>
                    {idx > 0 && <Separator className="mb-3" />}
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {stateBadge(v.state)}
                        <time
                          dateTime={v.timestamp}
                          className="text-xs text-muted-foreground"
                        >
                          {format(parseISO(v.timestamp), "MMM d, yyyy · HH:mm")}
                        </time>
                      </div>
                      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                        <span>
                          HR{" "}
                          <strong className="text-foreground">
                            {v.heartRate}
                          </strong>
                        </span>
                        <span>
                          SpO₂{" "}
                          <strong className="text-foreground">
                            {v.spo2}%
                          </strong>
                        </span>
                        <span>
                          Stress{" "}
                          <strong className="text-foreground">
                            {v.stressIndex}
                          </strong>
                        </span>
                      </div>
                    </div>
                    {v.note && (
                      <p className="mt-1.5 text-sm text-muted-foreground">
                        {v.note}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </section>
  );
}
