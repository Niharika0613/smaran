"use client";

import * as React from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, LogOut } from "lucide-react";

import { useSmaranStore } from "@/lib/store/smaran-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/smaran/theme-toggle";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";

import { StepStaff } from "./intake-progress";
import { StepBasics } from "./step-basics";
import { StepMedical } from "./step-medical";
import { StepPreferences } from "./step-preferences";
import { StepPhotos } from "./step-photos";
import { StepReview } from "./step-review";
import { IntakeGeneration } from "./intake-generation";
import {
  basicsIsValid,
  buildCreatePayload,
  initialFormState,
  type IntakeFormState,
  type PlaylistResponse,
  type StepId,
} from "./intake-types";

type Phase = "editing" | "generating" | "playlist";

export function IntakeView() {
  const { exitToLanding, enterAsPatient, enterAsDoctor, setActivePatient } =
    useSmaranStore();
  const reduce = useReducedMotion();

  const [step, setStep] = React.useState<StepId>(1);
  const [completed, setCompleted] = React.useState<Set<StepId>>(new Set([1]));
  const [form, setForm] = React.useState<IntakeFormState>(initialFormState);
  const [showBasicsErrors, setShowBasicsErrors] = React.useState(false);
  const [phase, setPhase] = React.useState<Phase>("editing");
  const [createdPatientId, setCreatedPatientId] = React.useState<string | null>(
    null
  );

  const set = React.useCallback((patch: Partial<IntakeFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  }, []);

  // ── Create patient ───────────────────────────────────────────────────────
  const createMutation = useMutation({
    mutationFn: async () => {
      const payload = buildCreatePayload(form);
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        throw new Error(json?.error ?? "Could not create the patient.");
      }
      return json.patient as { id: string; name: string };
    },
    onSuccess: (patient) => {
      setActivePatient(patient.id);
      setCreatedPatientId(patient.id);
      setPhase("generating");
      toast.success(`${patient.name} created — composing the evening.`);
    },
    onError: (e: Error) => {
      // Stay on step 5 per spec.
      toast.error(e.message || "Could not create the patient.");
    },
  });

  // ── Playlist fetch — fires as soon as we have a createdPatientId ──────────
  const playlistQuery = useQuery({
    queryKey: ["intake-playlist", createdPatientId],
    queryFn: async (): Promise<PlaylistResponse> => {
      if (!createdPatientId) throw new Error("No patient id");
      const res = await fetch(
        `/api/patients/${createdPatientId}/tracks?targetBpm=60&limit=12`
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? "Could not rank the playlist.");
      return json as PlaylistResponse;
    },
    enabled: !!createdPatientId,
    retry: 1,
  });

  // ── Generation animation timer: ~3500ms, then reveal ─────────────────────
  React.useEffect(() => {
    if (phase !== "generating" || !createdPatientId) return;
    const t = window.setTimeout(() => setPhase("playlist"), 3500);
    return () => window.clearTimeout(t);
  }, [phase, createdPatientId]);

  // ── Navigation ───────────────────────────────────────────────────────────
  function goNext() {
    if (step === 1) {
      if (!basicsIsValid(form)) {
        setShowBasicsErrors(true);
        toast.error("Please add a name and a valid birth year to continue.");
        return;
      }
      setShowBasicsErrors(false);
    }
    setCompleted((prev) => new Set(prev).add((step + 1) as StepId));
    setStep(Math.min(5, (step + 1) as StepId) as StepId);
    scrollToTop();
  }

  function goBack() {
    if (step <= 1) return;
    setStep((step - 1) as StepId);
    scrollToTop();
  }

  function jumpTo(target: StepId) {
    if (target === step) return;
    // Only allow jumping backward or to already-touched steps.
    if (target < step || completed.has(target)) {
      // Gate basics before reaching step 2+.
      if (target >= 2 && !basicsIsValid(form)) {
        setShowBasicsErrors(true);
        setStep(1);
        toast.error("Please add a name and a valid birth year to continue.");
        return;
      }
      setStep(target);
      scrollToTop();
    }
  }

  function scrollToTop() {
    if (typeof document === "undefined") return;
    const el = document.getElementById("intake-content");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleCreate() {
    if (!basicsIsValid(form)) {
      setShowBasicsErrors(true);
      setStep(1);
      toast.error("Please add a name and a valid birth year first.");
      return;
    }
    createMutation.mutate();
  }

  function handleRetryPlaylist() {
    playlistQuery.refetch();
  }

  const isGenerating = phase === "generating";
  const canGoBack = step > 1 && phase === "editing";
  const canGoNext = step < 5 && phase === "editing";

  return (
    <div className="min-h-screen flex flex-col">
      <SonnerToaster richColors position="top-center" />

      {/* Ambient warm halo */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-64 ember-glow opacity-70"
        aria-hidden="true"
      />

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-40 glass-strong border-b border-border"
        role="banner"
      >
        <nav
          className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6"
          aria-label="Intake"
        >
          <button
            type="button"
            onClick={exitToLanding}
            className="group flex items-baseline gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            aria-label="Smaran — exit to landing"
          >
            <span className="font-display text-2xl font-semibold tracking-tight text-foreground">
              Smaran
            </span>
            <span className="font-deva text-lg font-medium text-[var(--ember)] deva-glow">
              स्मरण
            </span>
          </button>

          <div className="hidden md:flex flex-1 justify-center">
            {phase === "editing" && (
              <StepStaff
                current={step}
                completed={completed}
                onJump={(id) => jumpTo(id)}
              />
            )}
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="default"
              onClick={exitToLanding}
              aria-label="Exit to landing"
              className="min-h-11"
            >
              <LogOut className="size-4" />
              <span className="hidden sm:inline">Exit</span>
            </Button>
          </div>
        </nav>
        {/* Mobile staff */}
        {phase === "editing" && (
          <div className="md:hidden px-4 pb-3">
            <StepStaff
              current={step}
              completed={completed}
              onJump={(id) => jumpTo(id)}
            />
          </div>
        )}
      </header>

      {/* ── Main ───────────────────────────────────────────────────────────── */}
      <main
        className="flex-1 w-full"
        id="intake-content"
        role="main"
        aria-labelledby="intake-heading"
      >
        <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-6 md:py-10">
          <h1 id="intake-heading" className="sr-only">
            Caregiver intake wizard
          </h1>

          {phase === "editing" ? (
            <div className="flex flex-col gap-6">
              <Card className="glass-panel border-border shadow-sm py-0 gap-0">
                <CardContent className="p-5 md:p-8">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={step}
                      initial={reduce ? false : { opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={reduce ? {} : { opacity: 0, x: -24 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] as const }}
                    >
                      {step === 1 && (
                        <StepBasics
                          form={form}
                          set={set}
                          showErrors={showBasicsErrors}
                        />
                      )}
                      {step === 2 && <StepMedical form={form} set={set} />}
                      {step === 3 && <StepPreferences form={form} set={set} />}
                      {step === 4 && <StepPhotos form={form} set={set} />}
                      {step === 5 && (
                        <StepReview
                          form={form}
                          onCreate={handleCreate}
                          creating={createMutation.isPending}
                          onEdit={(s) => setStep(s)}
                        />
                      )}
                    </motion.div>
                  </AnimatePresence>
                </CardContent>
              </Card>

              {/* Wizard footer nav */}
              <div className="flex items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="default"
                  onClick={goBack}
                  disabled={!canGoBack}
                  className="min-h-11"
                >
                  <ArrowLeft className="size-4" />
                  Back
                </Button>

                <p className="text-xs text-muted-foreground tabular-nums">
                  Step {step} of 5
                </p>

                {canGoNext ? (
                  <Button
                    type="button"
                    size="default"
                    onClick={goNext}
                    className="min-h-11"
                  >
                    Next
                    <ArrowRight className="size-4" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="default"
                    onClick={handleCreate}
                    disabled={createMutation.isPending}
                    className="min-h-11"
                  >
                    {createMutation.isPending ? "Composing…" : "Generate"}
                    {!createMutation.isPending && <ArrowRight className="size-4" />}
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <Card className="glass-panel border-border shadow-sm py-0 gap-0">
              <CardContent className="p-5 md:p-10">
                <IntakeGeneration
                  phase={isGenerating ? "generating" : "playlist"}
                  patientName={form.name.trim() || "their"}
                  playlist={playlistQuery.data ?? null}
                  loadingPlaylist={playlistQuery.isLoading || playlistQuery.isFetching}
                  error={
                    playlistQuery.isError
                      ? playlistQuery.error instanceof Error
                        ? playlistQuery.error.message
                        : "Could not rank the playlist."
                      : null
                  }
                  onRetry={handleRetryPlaylist}
                  onHandToPatient={() =>
                    createdPatientId && enterAsPatient(createdPatientId)
                  }
                  onOpenConsole={() =>
                    createdPatientId && enterAsDoctor(createdPatientId)
                  }
                />
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      {/* ── Footer (sticky via mt-auto) ───────────────────────────────────── */}
      <footer
        className="mt-auto glass-panel border-t border-border/50 px-4 md:px-6 py-3 text-[11px] md:text-xs text-muted-foreground flex flex-col md:flex-row md:items-center md:justify-between gap-2"
        role="contentinfo"
      >
        <p className="leading-relaxed max-w-3xl">
          Smaran is an assistive, non-pharmacological supportive platform — not
          a clinical diagnostic system or medical treatment. Caregiver-proxy
          consent.
        </p>
        <p className="whitespace-nowrap md:self-auto">
          &copy; {new Date().getFullYear()} Smaran
        </p>
      </footer>
    </div>
  );
}
