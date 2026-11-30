"use client";

// Smaran — Patient Lounge (Paper & Bordeaux)
// Plays REAL song audio (30s legal iTunes previews) via an <audio> element.
// The iso-principle is the visual deceleration (tempo → resting BPM over the
// song) + cross-song sequencing (calmer songs as the session advances).

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Music } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { useSmaranStore } from "@/lib/store/smaran-store";
import { cn } from "@/lib/utils";
import type { RankedTrack, PatientDTO, SessionAction } from "@/lib/types/smaran";
import { LoungeTopBar } from "./lounge-top-bar";
import { VinylStage } from "./vinyl-stage";
import { MemoryStage } from "./memory-stage";
import { IsoPanel } from "./iso-panel";
import { TrackList } from "./track-list";
import { LoungeFooter } from "./lounge-footer";

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

function Backdrop({ isPlaying }: { isPlaying: boolean }) {
  return (
    <>
      <div className={cn("aurora", isPlaying && "is-playing")} aria-hidden />
      <div className="vignette" aria-hidden />
      <div className="grain-overlay" aria-hidden />
    </>
  );
}

export function PatientLounge() {
  const store = useSmaranStore();
  const qc = useQueryClient();

  const activePatientId = store.activePatientId;
  const targetBpm = store.targetBpm;
  const mood = store.mood;

  // ── Patient + tracks ────────────────────────────────────────────────────
  const patientQuery = useQuery({
    queryKey: ["patient", activePatientId],
    queryFn: async () => {
      const res = await fetch(`/api/patients/${activePatientId}`);
      if (!res.ok) throw new Error("Patient fetch failed");
      return (await res.json()).patient as PatientDTO;
    },
    enabled: !!activePatientId,
  });

  const tracksQuery = useQuery({
    queryKey: ["tracks", activePatientId, targetBpm],
    queryFn: async () => {
      const res = await fetch(
        `/api/patients/${activePatientId}/tracks?targetBpm=${targetBpm}&limit=12`
      );
      if (!res.ok) throw new Error("Tracks fetch failed");
      const json = await res.json();
      return {
        era: json.era as { start: number; end: number },
        tracks: json.tracks as RankedTrack[],
      };
    },
    enabled: !!activePatientId,
  });

  const tracks = tracksQuery.data?.tracks ?? [];
  const era = tracksQuery.data?.era;
  const patient = patientQuery.data ?? null;

  // ── Selected track ──────────────────────────────────────────────────────
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);

  const visibleTracks = useMemo(() => {
    if (!mood) return tracks;
    const q = mood.toLowerCase();
    return tracks.filter((t) => t.moodTag && t.moodTag.toLowerCase().includes(q));
  }, [tracks, mood]);

  const selectedTrack = useMemo(() => {
    const inVisible = visibleTracks.find((t) => t.id === selectedTrackId);
    if (inVisible) return inVisible;
    const inAll = tracks.find((t) => t.id === selectedTrackId);
    if (inAll) return inAll;
    return visibleTracks[0] ?? tracks[0] ?? null;
  }, [tracks, visibleTracks, selectedTrackId]);

  const activeTrackId = selectedTrack?.id ?? null;

  // ── Real audio: resolve the 30s preview for the selected track ───────────
  const previewQuery = useQuery({
    queryKey: ["preview", selectedTrack?.id],
    queryFn: async () => {
      const res = await fetch(`/api/tracks/${selectedTrack!.id}/preview`);
      if (!res.ok) throw new Error("Preview fetch failed");
      const json = await res.json();
      return { previewUrl: (json.previewUrl as string | null) ?? null };
    },
    enabled: !!selectedTrack,
  });
  const previewUrl = previewQuery.data?.previewUrl ?? null;
  const previewLoading = previewQuery.isLoading;

  // ── Audio element + playback state ───────────────────────────────────────
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0..1 over the current song
  const [currentBpm, setCurrentBpm] = useState(0);
  const playStartRef = useRef<number | null>(null);
  const completedRef = useRef<string | null>(null);
  const playTokenRef = useRef(0); // guards against stale async play attempts

  // ── Feedback ─────────────────────────────────────────────────────────────
  const feedbackMutation = useMutation({
    mutationFn: async (body: { patientId: string; trackId: string; action: SessionAction; durationSec?: number }) => {
      const res = await fetch("/api/sessions/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Feedback failed");
      return res.json();
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["patient", vars.patientId] });
      qc.invalidateQueries({ queryKey: ["tracks", vars.patientId, targetBpm] });
    },
  });

  function sendFeedback(trackId: string | undefined, action: SessionAction, durationSec = 0) {
    if (!activePatientId || !trackId) return;
    feedbackMutation.mutate({ patientId: activePatientId, trackId, action, durationSec });
  }

  // ── Core: play a specific track ──────────────────────────────────────────
  async function playTrack(track: RankedTrack) {
    const a = audioRef.current;
    if (!a) return;

    // If a preview hasn't resolved yet, wait briefly then retry.
    if (previewLoading) {
      toast.message("Resolving the song…");
      return;
    }
    if (!previewUrl) {
      toast.error("No preview available for this track — try another from the list.");
      return;
    }

    const token = ++playTokenRef.current;
    completedRef.current = null;
    if (a.src !== previewUrl) a.src = previewUrl;
    try {
      await a.play();
      if (token !== playTokenRef.current) return; // a newer play superseded this
      setIsPlaying(true);
      playStartRef.current = Date.now();
    } catch {
      toast.error("Tap play once more to start the audio.");
    }
  }

  function pauseTrack() {
    audioRef.current?.pause();
    setIsPlaying(false);
  }

  // ── Controls ─────────────────────────────────────────────────────────────
  function handlePlay() {
    if (!selectedTrack) {
      toast.error("Pick a track from tonight's selection first.");
      return;
    }
    if (isPlaying) return;
    playTrack(selectedTrack);
  }
  function handlePause() {
    pauseTrack();
  }
  function pickNeighbour(delta: number): RankedTrack | null {
    if (visibleTracks.length === 0) return null;
    const idx = selectedTrack ? visibleTracks.findIndex((t) => t.id === selectedTrack.id) : -1;
    const nextIdx = idx < 0 ? 0 : (idx + delta + visibleTracks.length) % visibleTracks.length;
    return visibleTracks[nextIdx] ?? null;
  }
  function selectAndMaybePlay(track: RankedTrack, autoplay: boolean) {
    setSelectedTrackId(track.id);
    completedRef.current = null;
    if (autoplay) {
      // Defer to next tick so previewQuery re-keys to the new track.
      setTimeout(() => playTrack(track), 0);
    }
  }
  function handlePrev() {
    const t = pickNeighbour(-1);
    if (t) selectAndMaybePlay(t, isPlaying);
  }
  function handleNext() {
    const t = pickNeighbour(1);
    if (t) selectAndMaybePlay(t, isPlaying);
  }
  function handleReplay() {
    if (!selectedTrack) return;
    sendFeedback(selectedTrack.id, "replay");
    const a = audioRef.current;
    if (a) { a.currentTime = 0; }
    playTrack(selectedTrack);
  }
  function handleSkip() {
    if (!selectedTrack) return;
    sendFeedback(selectedTrack.id, "skip");
    handleNext();
  }
  function handleSelectTrack(track: RankedTrack) {
    selectAndMaybePlay(track, isPlaying);
  }
  function handleZoom(trackId: string) {
    sendFeedback(trackId, "zoom");
  }
  function handleBeginEveningCalm() {
    if (!selectedTrack) {
      toast.error("Pick a track first.");
      return;
    }
    playTrack(selectedTrack);
  }

  // ── Audio element events ─────────────────────────────────────────────────
  function onTimeUpdate() {
    const a = audioRef.current;
    if (!a || !a.duration) return;
    const p = Math.min(a.currentTime / a.duration, 1);
    setProgress(p);
    const start = selectedTrack?.tempo || 75;
    setCurrentBpm(Math.round(start + (targetBpm - start) * easeOutCubic(p)));
  }
  function onEnded() {
    // Auto-complete + advance to the next song (keeps the session going).
    if (selectedTrack) {
      const elapsed = playStartRef.current ? Math.round((Date.now() - playStartRef.current) / 1000) : 0;
      if (completedRef.current !== selectedTrack.id) {
        completedRef.current = selectedTrack.id;
        sendFeedback(selectedTrack.id, "complete", elapsed);
      }
    }
    setIsPlaying(false);
    setProgress(0);
    handleNext();
  }
  function onPlay() { setIsPlaying(true); }
  function onPause() { setIsPlaying(false); }

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      const a = audioRef.current;
      if (a) { a.pause(); a.src = ""; }
    };
  }, []);

  const startBpmForChart = selectedTrack?.tempo || 75;

  // ── Guards ───────────────────────────────────────────────────────────────
  if (!activePatientId) {
    return (
      <div className="relative min-h-screen flex flex-col">
        <Backdrop isPlaying={false} />
        <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="glass-strong rounded-2xl p-8 max-w-md text-center flex flex-col items-center gap-5">
            <div className="flex items-center justify-center size-14 rounded-full bg-accent text-accent-foreground"><Music className="size-6" aria-hidden /></div>
            <span className="eyebrow">No listener selected</span>
            <h2 className="font-display text-3xl font-semibold leading-tight text-foreground">Choose someone to listen with</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">Return to the landing page and choose a listener to begin an evening calm session.</p>
            <Button onClick={() => store.exitToLanding()} className="bg-primary text-primary-foreground hover:bg-primary/90 min-h-11 px-6">Back to Landing</Button>
          </motion.div>
        </div>
        <Toaster />
      </div>
    );
  }

  if (patientQuery.isLoading || !patient) {
    return (
      <div className="relative min-h-screen flex flex-col">
        <Backdrop isPlaying={false} />
        <div className="relative z-10 flex flex-col flex-1">
          <LoungeTopBar patientName="…" isPlaying={false} onExit={() => store.exitToLanding()} />
          <main className="flex-1 grid lg:grid-cols-[1.2fr_0.8fr] gap-6 p-4 sm:p-6 lg:p-8">
            <Skeleton className="h-[34rem] rounded-2xl" />
            <div className="flex flex-col gap-6"><Skeleton className="h-72 rounded-2xl" /><Skeleton className="h-64 rounded-2xl" /></div>
            <div className="lg:col-span-2"><Skeleton className="h-80 rounded-2xl" /></div>
          </main>
          <LoungeFooter onExit={() => store.exitToLanding()} />
        </div>
        <Toaster />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col">
      <Backdrop isPlaying={isPlaying} />
      {/* Real audio element (hidden) */}
      <audio
        ref={audioRef}
        preload="auto"
        onTimeUpdate={onTimeUpdate}
        onEnded={onEnded}
        onPlay={onPlay}
        onPause={onPause}
        className="hidden"
      />

      <div className="relative z-10 flex flex-col flex-1">
        <Toaster />

        <LoungeTopBar patientName={patient.name} isPlaying={isPlaying} onExit={() => store.exitToLanding()} />

        <main className="flex-1 grid lg:grid-cols-[1.2fr_0.8fr] gap-6 p-4 sm:p-6 lg:p-8">
          <VinylStage
            track={selectedTrack}
            isPlaying={isPlaying}
            onPlay={handlePlay}
            onPause={handlePause}
            onPrev={handlePrev}
            onNext={handleNext}
            onReplay={handleReplay}
            onSkip={handleSkip}
            mood={mood}
            onMoodSelect={(m) => store.setMood(m)}
          />

          <div className="flex flex-col gap-6">
            <MemoryStage patient={patient} track={selectedTrack} targetBpm={targetBpm} onZoom={handleZoom} />
            <IsoPanel
              currentBpm={isPlaying ? currentBpm : startBpmForChart}
              targetBpm={targetBpm}
              progress={isPlaying ? progress : 0}
              startBpm={startBpmForChart}
              isPlaying={isPlaying}
              onBegin={handleBeginEveningCalm}
            />
          </div>

          <div className="lg:col-span-2">
            <TrackList tracks={visibleTracks} activeTrackId={activeTrackId} onSelect={handleSelectTrack} era={era} />
          </div>
        </main>

        <LoungeFooter onExit={() => store.exitToLanding()} />
      </div>
    </div>
  );
}
