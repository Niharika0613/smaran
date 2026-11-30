"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { Clock, Sun, Globe, Languages, HeartPulse, DoorOpen, LogOut, FileDown, UserPlus } from "lucide-react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSmaranStore } from "@/lib/store/smaran-store";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/smaran/theme-toggle";
import type { PatientDTO } from "@/lib/types/smaran";
import { TimelineTab } from "./timeline-tab";
import { CognitiveTab } from "./cognitive-tab";
import { VitalsTab } from "./vitals-tab";
import { NotesTab } from "./notes-tab";

interface RosterPatient {
  id: string;
  name: string;
  birthYear: number;
  hometown: string;
  culture: string;
  diagnosis: string;
  primaryLanguage: string;
  sundowningWindow: string;
  avatarColor: string;
  eraStart: number;
  eraEnd: number;
  milestoneCount: number;
  sessionCount: number;
  latestMmse: number | null;
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
}

function formatListenTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${sec}s`;
}

function avatarText(color: string): string {
  // Choose a legible foreground (cream) for any deep warm avatar fill.
  return "oklch(0.98 0.01 85)";
}

interface PatientRowProps {
  patient: RosterPatient;
  active: boolean;
  onSelect: (id: string) => void;
}

function PatientRow({ patient, active, onSelect }: PatientRowProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(patient.id)}
      aria-pressed={active}
      aria-label={`Select patient ${patient.name}, ${patient.diagnosis}, MMSE ${patient.latestMmse ?? "—"}`}
      className={cn(
        "flex w-full items-start gap-3 rounded-lg border border-transparent p-3 text-left transition-colors",
        "min-h-14 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
        active
          ? "bg-accent border-border shadow-sm"
          : "hover:bg-accent/60"
      )}
    >
      <Avatar className="size-9 shrink-0">
        <AvatarFallback
          className="font-display text-xs"
          style={{
            backgroundColor: patient.avatarColor,
            color: avatarText(patient.avatarColor),
          }}
        >
          {initialsOf(patient.name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-medium text-foreground">
            {patient.name}
          </span>
          {patient.latestMmse != null && (
            <span className="shrink-0 text-[10px] text-muted-foreground">
              {patient.latestMmse}/30
            </span>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary" className="text-[10px]">
            {patient.diagnosis}
          </Badge>
          <span className="text-[10px] text-muted-foreground">
            {patient.eraStart}–{patient.eraEnd}
          </span>
        </div>
      </div>
    </button>
  );
}

interface PatientProfileHeaderProps {
  patient: PatientDTO;
}

function PatientProfileHeader({ patient }: PatientProfileHeaderProps) {
  const sundown = patient.sundowningWindow || "—";
  return (
    <Card className="glass-panel">
      <CardContent className="px-4 py-5 sm:px-6 sm:py-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <Avatar className="size-16 shrink-0 sm:size-20" aria-hidden="true">
            <AvatarFallback
              className="font-display text-xl"
              style={{
                backgroundColor: patient.avatarColor,
                color: avatarText(patient.avatarColor),
              }}
            >
              {initialsOf(patient.name)}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="font-display text-2xl leading-tight text-foreground sm:text-3xl">
                {patient.name}
              </h1>
              <Badge variant="secondary" className="text-xs">
                {patient.diagnosis}
              </Badge>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3" aria-hidden="true" />
                b. {patient.birthYear}
              </span>
              <span className="inline-flex items-center gap-1">
                <Globe className="size-3" aria-hidden="true" />
                {patient.hometown}
              </span>
              <span className="inline-flex items-center gap-1">
                <Sun className="size-3" aria-hidden="true" />
                {patient.culture}
              </span>
              <span className="inline-flex items-center gap-1">
                <Languages className="size-3" aria-hidden="true" />
                {patient.primaryLanguage}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
                <Sun className="size-3" aria-hidden="true" />
                Sundowning {sundown}
              </span>
              <Badge variant="outline" className="text-xs">
                Reminiscence era {patient.eraStart}–{patient.eraEnd}
              </Badge>
              <Badge variant="outline" className="text-xs">
                {formatListenTime(patient.totalListenSec)} listened
              </Badge>
              <Badge variant="outline" className="text-xs">
                {patient.sessionCount} session
                {patient.sessionCount === 1 ? "" : "s"}
              </Badge>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface TabContainerProps {
  patient: PatientDTO;
}

function TabContainer({ patient }: TabContainerProps) {
  return (
    <Tabs defaultValue="timeline" className="w-full">
      <TabsList
        className="h-auto flex-wrap bg-muted/60"
        aria-label="Clinical portal sections"
      >
        <TabsTrigger
          value="timeline"
          className="min-h-11 px-3 py-2 text-xs sm:text-sm"
        >
          Memory Timeline
        </TabsTrigger>
        <TabsTrigger
          value="cognitive"
          className="min-h-11 px-3 py-2 text-xs sm:text-sm"
        >
          Cognitive Trajectory
        </TabsTrigger>
        <TabsTrigger
          value="vitals"
          className="min-h-11 px-3 py-2 text-xs sm:text-sm"
        >
          Vitals &amp; Sessions
        </TabsTrigger>
        <TabsTrigger
          value="notes"
          className="min-h-11 px-3 py-2 text-xs sm:text-sm"
        >
          Clinical Notes
        </TabsTrigger>
      </TabsList>

      <TabsContent value="timeline" className="mt-4">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <TimelineTab patient={patient} />
        </motion.div>
      </TabsContent>

      <TabsContent value="cognitive" className="mt-4">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <CognitiveTab patient={patient} />
        </motion.div>
      </TabsContent>

      <TabsContent value="vitals" className="mt-4">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <VitalsTab patient={patient} />
        </motion.div>
      </TabsContent>

      <TabsContent value="notes" className="mt-4">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <NotesTab patient={patient} />
        </motion.div>
      </TabsContent>
    </Tabs>
  );
}

function PortalSkeleton() {
  return (
    <div className="flex flex-1">
      <aside
        className="hidden w-72 shrink-0 border-r border-border p-4 md:block"
        aria-hidden="true"
      >
        <Skeleton className="mb-3 h-5 w-24" />
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      </aside>
      <main className="flex-1 p-4 md:p-8">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="mt-4 h-12 w-72" />
        <div className="mt-6 space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      </main>
    </div>
  );
}

export function ClinicalPortal() {
  const activePatientId = useSmaranStore((s) => s.activePatientId);
  const setActivePatient = useSmaranStore((s) => s.setActivePatient);
  const enterAsPatient = useSmaranStore((s) => s.enterAsPatient);
  const enterIntake = useSmaranStore((s) => s.enterIntake);
  const exitToLanding = useSmaranStore((s) => s.exitToLanding);

  const { data: roster, isLoading: rosterLoading } = useQuery<RosterPatient[]>({
    queryKey: ["patients"],
    queryFn: async () => {
      const res = await fetch("/api/patients");
      if (!res.ok) throw new Error("Failed to load patients");
      const json = (await res.json()) as { patients: RosterPatient[] };
      return json.patients;
    },
  });

  // Auto-pick the first patient if none is active.
  useEffect(() => {
    if (!activePatientId && roster && roster.length > 0) {
      setActivePatient(roster[0].id);
    }
  }, [activePatientId, roster, setActivePatient]);

  const {
    data: patientDetail,
    isLoading: patientLoading,
    isError: patientError,
  } = useQuery<PatientDTO>({
    queryKey: ["patient", activePatientId],
    queryFn: async () => {
      if (!activePatientId) throw new Error("No patient selected");
      const res = await fetch(`/api/patients/${activePatientId}`);
      if (!res.ok) throw new Error("Failed to load patient");
      const json = (await res.json()) as { patient: PatientDTO };
      return json.patient;
    },
    enabled: !!activePatientId,
  });

  const rosterReady = !!roster && roster.length > 0;
  // Treat "roster loaded but we still need to auto-pick the first patient"
  // as a loading state to avoid an empty-state flash before the effect fires.
  const autoPickPending = !activePatientId && rosterReady;
  const loading =
    rosterLoading ||
    autoPickPending ||
    (!!activePatientId && patientLoading);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* ── Top bar ─────────────────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/75"
        role="banner"
      >
        <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-xl tracking-tight text-foreground sm:text-2xl">
              Smaran
            </span>
            <span
              className="font-deva text-base text-primary sm:text-lg"
              aria-hidden="true"
            >
              स्मरण
            </span>
            <Badge
              variant="outline"
              className="hidden text-[10px] uppercase tracking-wide text-muted-foreground sm:inline-flex"
            >
              Clinical Portal
            </Badge>
          </div>

          <nav
            className="flex items-center gap-2"
            aria-label="Portal navigation"
          >
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() =>
                activePatientId && enterAsPatient(activePatientId)
              }
              disabled={!activePatientId}
              className="min-h-10"
              aria-label="Open the patient lounge for the active patient"
            >
              <DoorOpen className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Open Patient Lounge</span>
              <span className="sm:hidden">Lounge</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                activePatientId &&
                window.open(
                  `/api/reports/monthly-pdf?patientId=${activePatientId}`,
                  "_blank",
                  "noopener,noreferrer"
                )
              }
              disabled={!activePatientId}
              className="min-h-10"
              aria-label="Download monthly clinical PDF report"
            >
              <FileDown className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Monthly PDF</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={enterIntake}
              className="min-h-10"
              aria-label="Register a new patient"
            >
              <UserPlus className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Add Patient</span>
            </Button>
            <ThemeToggle />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={exitToLanding}
              className="min-h-10"
              aria-label="Exit to landing page"
            >
              <LogOut className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Exit</span>
            </Button>
          </nav>
        </div>
      </header>

      {/* ── Body ────────────────────────────────────────────────────────── */}
      {loading ? (
        <PortalSkeleton />
      ) : !rosterReady ? (
        <main className="flex flex-1 items-center justify-center p-8 text-center">
          <p className="text-sm text-muted-foreground">
            No patients are registered yet. Seed the database and refresh.
          </p>
        </main>
      ) : patientError ? (
        <main className="flex flex-1 items-center justify-center p-8 text-center">
          <p className="text-sm text-destructive">
            Could not load this patient&apos;s record. Please try again.
          </p>
        </main>
      ) : (
        <div className="flex flex-1 min-h-0">
          {/* Sidebar (desktop) */}
          <aside
            className="hidden w-72 shrink-0 border-r border-border bg-sidebar/40 md:block"
            aria-label="Patient roster"
          >
            <ScrollArea className="h-[calc(100vh-4rem)]">
              <nav className="p-4" aria-label="Patients">
                <h2 className="mb-3 font-display text-sm uppercase tracking-wide text-muted-foreground">
                  Patients
                </h2>
                <ul className="space-y-1.5">
                  {roster!.map((p) => (
                    <li key={p.id}>
                      <PatientRow
                        patient={p}
                        active={p.id === activePatientId}
                        onSelect={setActivePatient}
                      />
                    </li>
                  ))}
                </ul>
              </nav>
            </ScrollArea>
          </aside>

          {/* Main */}
          <main
            className="flex-1 min-w-0 p-4 md:p-8"
            role="main"
          >
            {/* Mobile patient picker */}
            <div className="mb-4 md:hidden">
              <label
                htmlFor="patient-select"
                className="mb-1.5 block text-xs uppercase tracking-wide text-muted-foreground"
              >
                Patient
              </label>
              <Select
                value={activePatientId ?? ""}
                onValueChange={setActivePatient}
              >
                <SelectTrigger
                  id="patient-select"
                  className="min-h-11 w-full"
                  aria-label="Select patient"
                >
                  <SelectValue placeholder="Select a patient" />
                </SelectTrigger>
                <SelectContent>
                  {roster!.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      <span className="flex items-center gap-2">
                        <span
                          className="size-2 rounded-full"
                          style={{ backgroundColor: p.avatarColor }}
                          aria-hidden="true"
                        />
                        <span>{p.name}</span>
                        <span className="text-[10px] text-muted-foreground">
                          ({p.diagnosis})
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {patientDetail ? (
              <div className="space-y-6">
                <PatientProfileHeader patient={patientDetail} />

                <TabContainer patient={patientDetail} />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                <HeartPulse
                  className="size-8 text-muted-foreground"
                  aria-hidden="true"
                />
                <p className="text-sm text-muted-foreground">
                  Select a patient to view their clinical record.
                </p>
              </div>
            )}
          </main>
        </div>
      )}

      {/* ── Sticky footer ──────────────────────────────────────────────── */}
      <footer
        className="mt-auto border-t border-border bg-background/95 px-4 py-4 text-center sm:px-6"
        role="contentinfo"
      >
        <p className="mx-auto max-w-3xl text-[11px] leading-relaxed text-muted-foreground">
          Smaran is an assistive, non-pharmacological supportive platform — not
          a clinical diagnostic system or medical treatment. Caregiver-proxy
          consent. Explainable, deterministic clinical decision support.
        </p>
        <p className="mt-1.5 text-[11px] text-muted-foreground">
          © Smaran
        </p>
      </footer>
    </div>
  );
}
