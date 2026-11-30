"use client";

/* ═══════════════════════════════════════════════════════════════════════════
   Smaran — Landing (Paper & Bordeaux)
   Magazine-grade editorial. Warm paper ivory + charcoal ink + a single
   disciplined bordeaux accent. Solid surfaces, high contrast, restraint.
   Light is the default. Task c3.
   Overwrites src/components/views/landing/landing-view.tsx
   ═══════════════════════════════════════════════════════════════════════════ */

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { useTheme } from "next-themes";
import {
  ArrowRight,
  ArrowUpRight,
  Brain,
  Disc3,
  Images,
  Moon,
  Stethoscope,
  Sun,
  Users,
  Waves,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useSmaranStore } from "@/lib/store/smaran-store";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

// ─── Types ──────────────────────────────────────────────────────────────────
interface PatientSummary {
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
  severity: string | null;
  stage: string | null;
}
interface PatientsResponse {
  patients: PatientSummary[];
}

// ─── Helpers ────────────────────────────────────────────────────────────────
function initialsOf(name: string): string {
  const parts = name
    .replace(/\b(Col\.|Dr\.|Mr\.|Mrs\.|Ms\.|Prof\.)\b/g, "")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// ─── Motion ─────────────────────────────────────────────────────────────────
function useFadeUp() {
  const reduced = useReducedMotion();
  return React.useMemo<{ container: Variants; item: Variants }>(
    () => ({
      container: {
        hidden: {},
        visible: {
          transition: { staggerChildren: 0.09, delayChildren: 0.05 },
        },
      },
      item: reduced
        ? {
            hidden: { opacity: 0 },
            visible: { opacity: 1, transition: { duration: 0.3 } },
          }
        : {
            hidden: { opacity: 0, y: 24 },
            visible: {
              opacity: 1,
              y: 0,
              transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
            },
          },
    }),
    [reduced]
  );
}

// ─── Theme toggle (next-themes; both icons rendered, mode-gated visibility) ─
// Moon shows in light mode (click → dark); Sun shows in dark mode (click → light).
// Both always in the DOM, gated by the .dark class — no hydration mismatch.
function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const isDark = mounted ? resolvedTheme === "dark" : false;
  return (
    <button
      type="button"
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      aria-pressed={isDark}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="glass inline-flex size-11 items-center justify-center rounded-full text-foreground/70 transition-colors duration-300 hover:border-primary/40 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <Moon className="size-4 dark:hidden" />
      <Sun className="hidden size-4 dark:block" />
    </button>
  );
}

// ─── Equalizer (decorative, restrained) ─────────────────────────────────────
function Equalizer({ reduced }: { reduced: boolean | null }) {
  const heights = [9, 16, 24, 15, 21, 11];
  return (
    <div
      className="flex items-end gap-[3px]"
      role="img"
      aria-label="Audio is live"
      aria-hidden
    >
      {heights.map((h, i) => (
        <span
          key={i}
          className="eq-bar w-[3px]"
          style={{
            height: `${h}px`,
            animationDelay: `${i * 0.12}s`,
            animationPlayState: reduced ? "paused" : "running",
          }}
        />
      ))}
    </div>
  );
}

// ─── Turntable — quiet, elegant, a single bordeaux accent ───────────────────
function Turntable() {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 18 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 1, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto aspect-square w-full max-w-[360px] sm:max-w-[400px] lg:max-w-[420px]"
      aria-hidden
    >
      {/* quiet bordeaux paper warmth behind the platter (no glow spectacle) */}
      <div className="absolute inset-[8%] rounded-full bg-[radial-gradient(circle_at_50%_45%,color-mix(in_oklch,var(--bordeaux)_10%,transparent),transparent_66%)] blur-3xl" />

      {/* plinth — a soft solid paper ring */}
      <div className="absolute inset-0 rounded-full border border-border bg-card shadow-[0_36px_70px_-34px_rgba(0,0,0,0.30)]" />

      {/* vinyl */}
      <div
        className={cn(
          "absolute left-1/2 top-1/2 size-[80%] -translate-x-1/2 -translate-y-1/2 vinyl-record",
          !reduced && "vinyl-spin"
        )}
        style={{ ["--vinyl-duration" as never]: "5.4s" }}
      >
        <div className="absolute inset-0 vinyl-grooves" />
        <div className="absolute inset-0 vinyl-sheen" />

        {/* center label — the glowing emblem */}
        <div className="absolute left-1/2 top-1/2 flex size-[33%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full vinyl-label overflow-hidden">
          <img src="/smaran-icon.png" alt="Smaran" className="size-11 object-contain drop-shadow" />
        </div>

        {/* spindle */}
        <div className="absolute left-1/2 top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-foreground/90" />
      </div>

      {/* tonearm — dropped onto the playing surface */}
      <div className="absolute right-[7%] top-[12%] tonearm dropped">
        {/* pivot base */}
        <div className="size-4 rounded-full bg-[radial-gradient(circle_at_35%_30%,color-mix(in_oklch,var(--bordeaux)_72%,white_18%),var(--bordeaux)_68%,color-mix(in_oklch,var(--bordeaux)_55%,black_40%))] shadow-[0_2px_5px_rgba(0,0,0,0.22)]" />
        {/* shaft — anchored at the pivot, angled down-left onto the record */}
        <div className="absolute right-0 top-0 origin-top-right rotate-[44deg]">
          <div className="h-[3px] w-[5.25rem] rounded-full bg-gradient-to-l from-foreground/70 via-foreground/45 to-border shadow-[0_1px_2px_rgba(0,0,0,0.18)]" />
          {/* cartridge head at the far (left) end */}
          <div className="absolute -left-1 top-1/2 size-2 -translate-y-1/2 rounded-[2px] bg-[color-mix(in_oklch,var(--bordeaux)_88%,black_12%)] shadow-[0_1px_3px_rgba(0,0,0,0.3)]" />
        </div>
      </div>
    </motion.div>
  );
}

// ─── The science — editorial 3-column, NOT three identical cards ────────────
interface ScienceItem {
  n: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
  cite: string;
}
const SCIENCE: ScienceItem[] = [
  {
    n: "01",
    icon: Brain,
    title: "Musical memory outlives language.",
    body:
      "Recognition memory for songs learned in youth remains intact deep into Alzheimer's disease, even after verbal recall has faded.",
    cite: "Jacobsen et al., 2015 · Brain",
  },
  {
    n: "02",
    icon: Images,
    title: "A photograph doubles the recall.",
    body:
      "Pairing a personal photograph with the era's music more than doubles the specific autobiographical memories a patient can produce.",
    cite: "El Haj et al., 2012 · Gerontology",
  },
  {
    n: "03",
    icon: Waves,
    title: "Tempo can be slowed, by design.",
    body:
      "The Iso-Principle matches the patient's present arousal, then decelerates toward a calmer resting state — a non-pharmacologic lever for sundowning.",
    cite: "Davis, 1948 · modern music therapy",
  },
];

function ScienceColumn({
  item,
  variants,
}: {
  item: ScienceItem;
  variants: Variants;
}) {
  const Icon = item.icon;
  return (
    <motion.article
      variants={variants}
      className="flex flex-col px-1 py-8 md:px-6 md:py-2"
    >
      <div className="flex items-start justify-between">
        <span className="font-display text-5xl font-light leading-none grad-text nums sm:text-6xl">
          {item.n}
        </span>
        <Icon className="size-5 text-muted-foreground/55" />
      </div>
      <h3 className="mt-6 font-display text-xl font-medium leading-snug text-foreground sm:text-2xl">
        {item.title}
      </h3>
      <p className="mt-3 text-[0.95rem] leading-relaxed text-muted-foreground">
        {item.body}
      </p>
      <p className="eyebrow mt-auto pt-6">{item.cite}</p>
    </motion.article>
  );
}

// ─── Roles — three short evocative lines in a single panel ──────────────────
interface RoleItem {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  line: string;
  body: string;
}
const ROLES: RoleItem[] = [
  {
    icon: Users,
    label: "Caregiver",
    line: "From intake to a daily ritual.",
    body:
      "A short, warm intake builds the era, the songs, and the photographs. Then the lounge becomes part of the day.",
  },
  {
    icon: Stethoscope,
    label: "Doctor",
    line: "Clinical clarity, gently.",
    body:
      "MMSE trajectories, vitals, and physician notes sit alongside every session, in one quiet chart.",
  },
  {
    icon: Disc3,
    label: "Patient",
    line: "A lounge, not a clinic.",
    body:
      "A vinyl record, a photograph, and a song from the year they were twenty. Nothing clinical on the screen.",
  },
];

// ─── Patient card — refined, eyebrow + muted text (no colored badges) ───────
function PatientCard({ p }: { p: PatientSummary }) {
  const enterAsPatient = useSmaranStore((s) => s.enterAsPatient);
  const enterAsDoctor = useSmaranStore((s) => s.enterAsDoctor);
  return (
    <article className="glass glass-hover flex flex-col rounded-2xl p-6">
      <div className="flex items-start gap-4">
        <div
          className="flex size-12 shrink-0 items-center justify-center rounded-full font-display text-base font-medium text-white shadow-[inset_0_-3px_8px_rgba(0,0,0,0.28),0_2px_6px_rgba(0,0,0,0.12)]"
          style={{ backgroundColor: p.avatarColor }}
          aria-hidden
        >
          {initialsOf(p.name)}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-xl font-medium leading-tight text-foreground">
            {p.name}
          </h3>
          <p className="mt-0.5 truncate text-sm text-muted-foreground">
            {p.hometown}
            {p.culture ? ` · ${p.culture}` : ""}
          </p>
        </div>
      </div>

      <p className="mt-5 text-[0.95rem] leading-relaxed text-foreground/80">
        {p.diagnosis}
      </p>

      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
        <div>
          <dt className="eyebrow">Formative era</dt>
          <dd className="mt-1 nums text-foreground/80">
            {p.eraStart}–{p.eraEnd}
          </dd>
        </div>
        <div>
          <dt className="eyebrow">MMSE</dt>
          <dd className="mt-1 nums text-foreground/80">
            {p.latestMmse != null ? `${p.latestMmse} / 30` : "—"}
          </dd>
        </div>
        <div>
          <dt className="eyebrow">Severity</dt>
          <dd className="mt-1 text-foreground/80">
            {p.severity ?? "Under assessment"}
          </dd>
        </div>
        <div>
          <dt className="eyebrow">Stage</dt>
          <dd className="mt-1 text-foreground/80">{p.stage ?? "—"}</dd>
        </div>
      </dl>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Button
          onClick={() => enterAsPatient(p.id)}
          className="h-11 flex-1"
          size="default"
        >
          <Disc3 className="size-4" />
          Open Lounge
        </Button>
        <Button
          onClick={() => enterAsDoctor(p.id)}
          variant="outline"
          className="h-11 flex-1"
          size="default"
        >
          <ArrowUpRight className="size-4" />
          Open in app
        </Button>
      </div>
    </article>
  );
}

function PatientSkeletonCard() {
  return (
    <div className="glass flex flex-col rounded-2xl p-6">
      <div className="flex items-start gap-4">
        <Skeleton className="size-12 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
      <Skeleton className="mt-5 h-4 w-full" />
      <Skeleton className="mt-2 h-4 w-2/3" />
      <div className="mt-5 grid grid-cols-2 gap-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
      <div className="mt-6 flex gap-2">
        <Skeleton className="h-11 flex-1" />
        <Skeleton className="h-11 flex-1" />
      </div>
    </div>
  );
}

function PatientsRoster() {
  const { data, isLoading, isError } = useQuery<PatientsResponse>({
    queryKey: ["patients", "landing"],
    queryFn: async () => {
      const r = await fetch("/api/patients");
      if (!r.ok) throw new Error("Failed to load patients");
      return r.json();
    },
  });

  const patients = (data?.patients ?? []).slice(0, 3);

  return (
    <section
      aria-labelledby="demo-heading"
      className="scroll-mt-28 px-6 py-20 sm:py-24 lg:px-10"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Demo residents</p>
            <h2
              id="demo-heading"
              className="mt-3 font-display text-3xl font-medium leading-tight text-foreground sm:text-4xl"
            >
              Three residents, ready to meet.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            Each is a complete record — era, milestones, MMSE, sessions. Open the
            lounge as them, or step into the app as their doctor.
          </p>
        </div>

        <div className="grad-line mt-8" />

        {isError ? (
          <div className="glass mt-8 rounded-2xl p-10 text-center">
            <p className="font-display text-lg text-foreground">
              The roster could not be loaded.
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Please try again in a moment.
            </p>
          </div>
        ) : isLoading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <PatientSkeletonCard />
            <PatientSkeletonCard />
            <PatientSkeletonCard />
          </div>
        ) : patients.length === 0 ? (
          <div className="glass mt-8 rounded-2xl p-10 text-center">
            <p className="font-display text-lg text-foreground">
              No residents yet.
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Run the seed, or add a patient through intake.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {patients.map((p) => (
              <PatientCard key={p.id} p={p} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

// ─── Main ───────────────────────────────────────────────────────────────────
export function LandingView() {
  const reduced = useReducedMotion();
  const { container, item } = useFadeUp();
  const enterApp = useSmaranStore((s) => s.enterApp);
  const enterAsDoctor = useSmaranStore((s) => s.enterAsDoctor);

  return (
    <div className="relative flex min-h-screen flex-col bg-background text-foreground">
      {/* background layers — quiet bordeaux paper warmth */}
      <div className="aurora" aria-hidden />
      <div className="vignette" aria-hidden />
      <div className="grain-overlay" aria-hidden />

      <div className="relative z-10 flex flex-1 flex-col">
        {/* ─── Header ──────────────────────────────────────────────────────── */}
        <header className="sticky top-0 z-50">
          <div className="glass-strong">
            <nav
              aria-label="Primary"
              className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-10"
            >
              <a
                href="#top"
                className="group flex items-baseline gap-2.5"
                aria-label="Smaran — back to top"
              >
                <span className="font-display text-2xl font-semibold tracking-tight text-foreground">
                  Smaran
                </span>
                <span className="font-deva text-base text-primary deva-glow">
                  स्मरण
                </span>
              </a>
              <div className="flex items-center gap-3">
                <ThemeToggle />
                <Button
                  onClick={() => enterApp("home")}
                  className="h-11"
                  size="default"
                >
                  Open the app
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </nav>
          </div>
          <div className="grad-line" />
        </header>

        {/* ─── Main ────────────────────────────────────────────────────────── */}
        <main className="flex-1" id="top">
          {/* ── Hero ──────────────────────────────────────────────────────── */}
          <section
            aria-labelledby="hero-heading"
            className="px-6 pb-16 pt-14 sm:pt-20 lg:px-10 lg:pb-24 lg:pt-28"
          >
            <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12 lg:gap-8">
              {/* copy */}
              <motion.div
                variants={container}
                initial="hidden"
                animate="visible"
                className="lg:col-span-7"
              >
                <motion.div variants={item} className="flex items-center gap-3">
                  <span
                    className="size-2 rounded-full bg-primary live-pulse"
                    aria-hidden
                  />
                  <span className="eyebrow">Smaran — memory, set to music</span>
                </motion.div>

                <motion.h1
                  variants={item}
                  id="hero-heading"
                  className="mt-6 font-display font-light text-foreground"
                  style={{ letterSpacing: "-0.03em", lineHeight: 0.98 }}
                >
                  <span className="block text-5xl sm:text-6xl lg:text-7xl">
                    Music is the
                  </span>
                  <span className="mt-1 block text-5xl italic grad-text sm:text-6xl lg:text-[5.5rem]">
                    last channel
                  </span>
                  <span className="mt-1 block text-5xl sm:text-6xl lg:text-7xl">
                    to a fading mind.
                  </span>
                </motion.h1>

                <motion.p
                  variants={item}
                  className="mt-7 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
                >
                  Smaran pairs each patient&apos;s formative-era songs with their
                  own photographs, then decelerates the tempo toward rest — a
                  drug-free companion through the long quiet of sundowning.
                </motion.p>

                <motion.div
                  variants={item}
                  className="mt-9 flex flex-col gap-3 sm:flex-row"
                >
                  <Button
                    onClick={() => enterApp("home")}
                    size="lg"
                    className="h-12 px-7 text-base"
                  >
                    Enter as caregiver
                    <ArrowRight className="size-4" />
                  </Button>
                  <Button
                    onClick={() => enterAsDoctor()}
                    variant="outline"
                    size="lg"
                    className="h-12 px-7 text-base"
                  >
                    <Stethoscope className="size-4" />
                    Enter as doctor
                  </Button>
                </motion.div>

                <motion.div
                  variants={item}
                  className="mt-10 flex items-center gap-4 text-muted-foreground"
                >
                  <Equalizer reduced={reduced} />
                  <span className="eyebrow nums">60 BPM · resting baseline</span>
                </motion.div>
              </motion.div>

              {/* turntable — floats gently when motion is allowed */}
              <div
                className={cn(
                  "lg:col-span-5",
                  !reduced && "float-slow"
                )}
              >
                <Turntable />
              </div>
            </div>
          </section>

          <div className="grad-line mx-auto max-w-7xl" />

          {/* ── Science ───────────────────────────────────────────────────── */}
          <section
            aria-labelledby="science-heading"
            className="scroll-mt-28 px-6 py-20 sm:py-24 lg:px-10"
          >
            <div className="mx-auto max-w-6xl">
              <p className="eyebrow">The science</p>
              <h2
                id="science-heading"
                className="mt-3 max-w-2xl font-display text-3xl font-medium leading-tight text-foreground sm:text-4xl"
              >
                Three findings Smaran is built on.
              </h2>
              <div className="grad-line mt-6" />

              <motion.div
                variants={container}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-80px" }}
                className="mt-2 grid grid-cols-1 md:grid-cols-[1fr_1px_1fr_1px_1fr]"
              >
                {SCIENCE.map((s, i) => (
                  <React.Fragment key={s.n}>
                    <ScienceColumn item={s} variants={item} />
                    {i < SCIENCE.length - 1 && (
                      <>
                        <div
                          className="grad-line-v hidden md:block"
                          aria-hidden
                        />
                        <div
                          className="grad-line block md:hidden"
                          aria-hidden
                        />
                      </>
                    )}
                  </React.Fragment>
                ))}
              </motion.div>
            </div>
          </section>

          <div className="grad-line mx-auto max-w-7xl" />

          {/* ── Roles ─────────────────────────────────────────────────────── */}
          <section
            aria-labelledby="roles-heading"
            className="scroll-mt-28 px-6 py-20 sm:py-24 lg:px-10"
          >
            <div className="mx-auto max-w-6xl">
              <p className="eyebrow">One app, three roles</p>
              <h2
                id="roles-heading"
                className="mt-3 max-w-2xl font-display text-3xl font-medium leading-tight text-foreground sm:text-4xl"
              >
                A single shell, three ways in.
              </h2>

              <motion.div
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="glass glass-hover mt-8 rounded-2xl p-6 sm:p-8 lg:p-10"
              >
                <div className="grid grid-cols-1 md:grid-cols-[1fr_1px_1fr_1px_1fr]">
                  {ROLES.map((r, i) => {
                    const Icon = r.icon;
                    return (
                      <React.Fragment key={r.label}>
                        <div className="px-1 py-5 md:px-6 md:py-2">
                          <div className="flex items-center gap-2.5">
                            <Icon className="size-4 text-primary" />
                            <span className="eyebrow">{r.label}</span>
                          </div>
                          <p className="mt-3 font-display text-lg font-medium leading-snug text-foreground sm:text-xl">
                            {r.line}
                          </p>
                          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                            {r.body}
                          </p>
                        </div>
                        {i < ROLES.length - 1 && (
                          <>
                            <div
                              className="grad-line-v hidden md:block"
                              aria-hidden
                            />
                            <div
                              className="grad-line block md:hidden"
                              aria-hidden
                            />
                          </>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>

                <div className="grad-line mt-8" />
                <div className="mt-6 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
                    Same patient, same data — the surface shifts to whoever is
                    holding the screen.
                  </p>
                  <Button
                    onClick={() => enterApp("home")}
                    className="h-11 shrink-0"
                    size="default"
                  >
                    Open the app
                    <ArrowRight className="size-4" />
                  </Button>
                </div>
              </motion.div>
            </div>
          </section>

          <div className="grad-line mx-auto max-w-7xl" />

          {/* ── Demo patients ─────────────────────────────────────────────── */}
          <PatientsRoster />
        </main>

        {/* ─── Footer (mt-auto) ──────────────────────────────────────────── */}
        <footer className="mt-auto">
          <div className="grad-line" />
          <div className="mx-auto max-w-7xl px-6 py-10 lg:px-10">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-center gap-2.5">
                <img
                  src="/smaran-icon.png"
                  alt="Smaran Logo"
                  className="size-8 rounded-lg object-contain shadow-sm"
                />
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-xl font-semibold tracking-tight text-foreground">
                    Smaran
                  </span>
                  <span className="font-deva text-sm text-primary deva-glow">
                    स्मरण
                  </span>
                </div>
              </div>
              <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
                Smaran is a companion prototype, not a medical device. It does
                not diagnose, treat, or replace clinical judgment. All clinical
                data shown is synthetic or de-identified. Always consult a
                qualified physician for decisions about a person&apos;s care.
              </p>
            </div>
            <div className="mt-8 flex flex-col gap-2 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground nums">
                © {new Date().getFullYear()} Smaran.
              </p>
              <p className="text-xs text-muted-foreground">
                Built for the ones we remember.
              </p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
