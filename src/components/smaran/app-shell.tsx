"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Home,
  Headphones,
  Images,
  Activity,
  FileText,
  UserPlus,
  DoorOpen,
  LogOut,
  Moon,
  Sun,
  Stethoscope,
  HeartHandshake,
} from "lucide-react";
import { useTheme } from "next-themes";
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
import { cn } from "@/lib/utils";
import { useSmaranStore, type AppSection, type Role } from "@/lib/store/smaran-store";
import type { PatientDTO, PatientSummaryDTO } from "@/lib/types/smaran";
import { CaregiverDashboard } from "@/components/smaran/caregiver-dashboard";
import { DoctorDashboard } from "@/components/smaran/doctor-dashboard";
import { TimelineTab } from "@/components/views/portal/timeline-tab";
import { CognitiveTab } from "@/components/views/portal/cognitive-tab";
import { VitalsTab } from "@/components/views/portal/vitals-tab";
import { NotesTab } from "@/components/views/portal/notes-tab";
import { ReportsSection } from "@/components/smaran/reports-section";

const NAV_BY_ROLE: Record<Role, { id: AppSection; label: string; icon: typeof Home }[]> = {
  caregiver: [
    { id: "home", label: "Home", icon: Home },
    { id: "memories", label: "Memories", icon: Images },
    { id: "reports", label: "Reports", icon: FileText },
  ],
  doctor: [
    { id: "home", label: "Home", icon: Home },
    { id: "clinical", label: "Clinical", icon: Activity },
    { id: "reports", label: "Reports", icon: FileText },
  ],
};

function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]).join("").toUpperCase();
}

function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-2.5 min-h-11 group" aria-label="Smaran — go home">
      <img
        src="/smaran-icon.png"
        alt="Smaran Logo"
        className="size-8 rounded-lg object-contain shadow-sm transition-transform group-hover:scale-105"
      />
      <div className="flex items-baseline gap-1.5">
        <span className="font-display text-2xl tracking-tight grad-text">Smaran</span>
        <span className="font-deva text-base text-primary/80 deva-glow" aria-hidden>स्मरण</span>
      </div>
    </button>
  );
}

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <Button
      variant="ghost" size="icon" className="min-h-10 min-w-10"
      aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
    >
      <Moon className="size-4 dark:hidden" aria-hidden />
      <Sun className="hidden size-4 dark:block" aria-hidden />
    </Button>
  );
}

export function AppShell() {
  const role = useSmaranStore((s) => s.role);
  const setRole = useSmaranStore((s) => s.setRole);
  const section = useSmaranStore((s) => s.section);
  const setSection = useSmaranStore((s) => s.setSection);
  const activePatientId = useSmaranStore((s) => s.activePatientId);
  const setActivePatient = useSmaranStore((s) => s.setActivePatient);
  const enterAsPatient = useSmaranStore((s) => s.enterAsPatient);
  const enterIntake = useSmaranStore((s) => s.enterIntake);
  const exitToLanding = useSmaranStore((s) => s.exitToLanding);
  const setView = useSmaranStore((s) => s.setView);

  const { data: roster, isLoading: rosterLoading } = useQuery<PatientSummaryDTO[]>({
    queryKey: ["patients"],
    queryFn: async () => (await (await fetch("/api/patients")).json()).patients,
  });

  useEffect(() => {
    if (!activePatientId && roster && roster.length > 0) setActivePatient(roster[0].id);
  }, [activePatientId, roster, setActivePatient]);

  const { data: patient, isLoading: patientLoading } = useQuery<PatientDTO>({
    queryKey: ["patient", activePatientId],
    queryFn: async () => (await (await fetch(`/api/patients/${activePatientId}`)).json()).patient,
    enabled: !!activePatientId,
  });

  const loading = rosterLoading || (!activePatientId && !!roster?.length) || (!!activePatientId && patientLoading);

  return (
    <div className="relative min-h-screen flex flex-col">
      <div className="aurora" aria-hidden />
      <div className="vignette" aria-hidden />
      <div className="grain-overlay" aria-hidden />

      {/* Top bar */}
      <header className="sticky top-0 z-30 glass-strong border-b border-border">
        <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Brand onClick={() => setSection("home")} />
            <Badge variant="outline" className="hidden md:inline-flex text-[10px] uppercase tracking-wide text-muted-foreground">
              {role === "doctor" ? "Doctor view" : "Caregiver view"}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            {/* Patient switcher */}
            {roster && roster.length > 0 && (
              <Select value={activePatientId ?? ""} onValueChange={setActivePatient}>
                <SelectTrigger className="h-10 w-40 sm:w-56 glass" aria-label="Switch patient">
                  <SelectValue placeholder="Select patient" />
                </SelectTrigger>
                <SelectContent>
                  {roster.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      <span className="flex items-center gap-2">
                        <span className="size-2 rounded-full" style={{ backgroundColor: p.avatarColor }} aria-hidden />
                        <span className="truncate">{p.name}</span>
                        {p.latestMmse != null && <span className="text-[10px] text-muted-foreground">{p.latestMmse}/30</span>}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button variant="outline" size="sm" onClick={enterIntake} className="min-h-10 gap-2">
              <UserPlus className="size-4" aria-hidden /> <span className="hidden sm:inline">Add Patient</span>
            </Button>
            <Button variant="default" size="sm" onClick={() => activePatientId && enterAsPatient(activePatientId)} disabled={!activePatientId} className="min-h-10 gap-2">
              <DoorOpen className="size-4" aria-hidden /> <span className="hidden sm:inline">Patient Lounge</span>
            </Button>
            <ThemeToggle />
            <Button variant="ghost" size="icon" onClick={exitToLanding} className="min-h-10 min-w-10" aria-label="Exit to landing">
              <LogOut className="size-4" aria-hidden />
            </Button>
          </div>
        </div>

        {/* Mobile section nav */}
        <nav className="flex md:hidden items-center gap-1 px-2 pb-2 overflow-x-auto no-scrollbar" aria-label="Sections">
          {NAV_BY_ROLE[role].map((n) => (
            <button key={n.id} onClick={() => setSection(n.id)}
              className={cn("flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs min-h-9 whitespace-nowrap",
                section === n.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
              <n.icon className="size-3.5" aria-hidden /> {n.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="relative z-10 flex flex-1 min-h-0">
        {/* Sidebar (desktop) */}
        <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar/60 backdrop-blur-xl">
          <ScrollArea className="flex-1">
            <nav className="p-3 space-y-1" aria-label="Primary">
              {NAV_BY_ROLE[role].map((n) => {
                const active = section === n.id;
                return (
                  <button key={n.id} onClick={() => setSection(n.id)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all min-h-11",
                      active ? "bg-primary/15 text-foreground border border-primary/30" : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground border border-transparent"
                    )}>
                    <n.icon className={cn("size-4", active && "text-primary")} aria-hidden />
                    {n.label}
                  </button>
                );
              })}
            </nav>

            {/* Role switcher */}
            <div className="px-3 pt-4">
              <p className="px-2 mb-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">View as</p>
              <div className="flex gap-1 rounded-xl bg-sidebar-accent/60 p-1">
                {(["caregiver", "doctor"] as Role[]).map((r) => (
                  <button key={r} onClick={() => { setRole(r); setSection("home"); }}
                    className={cn("flex-1 flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs min-h-9 transition-all",
                      role === r ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground")}>
                    {r === "doctor" ? <Stethoscope className="size-3.5" aria-hidden /> : <HeartHandshake className="size-3.5" aria-hidden />}
                    {r === "doctor" ? "Doctor" : "Caregiver"}
                  </button>
                ))}
              </div>
            </div>
          </ScrollArea>

          {patient && (
            <div className="border-t border-sidebar-border p-3">
              <div className="flex items-center gap-3 rounded-xl bg-sidebar-accent/50 p-2.5">
                <Avatar className="size-9">
                  <AvatarFallback className="font-display text-xs" style={{ backgroundColor: patient.avatarColor, color: "oklch(0.98 0.01 85)" }}>
                    {initialsOf(patient.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium">{patient.name}</p>
                  <p className="truncate text-[10px] text-muted-foreground">{patient.diagnosis}</p>
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* Main */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8" role="main">
          {loading || !patient ? (
            <div className="space-y-4">
              <Skeleton className="h-28 w-full rounded-2xl" />
              <div className="grid gap-4 sm:grid-cols-3"><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /></div>
              <Skeleton className="h-64 rounded-2xl" />
            </div>
          ) : (
            <motion.div key={section + patient.id + role} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
              {section === "home" && (role === "doctor" ? <DoctorDashboard patient={patient} /> : <CaregiverDashboard patient={patient} />)}
              {section === "memories" && <TimelineTab patient={patient} />}
              {section === "clinical" && <ClinicalSection patient={patient} />}
              {section === "reports" && <ReportsSection patient={patient} />}
            </motion.div>
          )}
        </main>
      </div>

      <footer className="relative z-10 mt-auto border-t border-border bg-background/60 px-4 py-3 text-center backdrop-blur">
        <p className="mx-auto max-w-3xl text-[11px] text-muted-foreground">
          Smaran is an assistive, non-pharmacological supportive platform — not a clinical diagnostic system or medical treatment. Caregiver-proxy consent.
        </p>
      </footer>
    </div>
  );
}

function ClinicalSection({ patient }: { patient: PatientDTO }) {
  // reuse the existing clinical tab components inside the new shell
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl text-foreground">Clinical detail</h2>
        <p className="text-sm text-muted-foreground">Cognitive trajectory, vitals &amp; notes for {patient.name}.</p>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <CognitiveTab patient={patient} />
        <div className="space-y-6"><VitalsTab patient={patient} /><NotesTab patient={patient} /></div>
      </div>
    </div>
  );
}
