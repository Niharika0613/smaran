"use client";

import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  ImagePlus,
  Volume2,
  Square,
  Loader2,
  ZoomIn,
  Quote,
  ImageIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import type {
  PatientDTO,
  RankedTrack,
  MilestoneDTO,
  PhotoDTO,
} from "@/lib/types/smaran";

interface MemoryStageProps {
  patient: PatientDTO;
  track: RankedTrack | null;
  targetBpm: number;
  onZoom: (trackId: string) => void;
}

interface MilestonePayload {
  patientId: string;
  year: number;
  title: string;
  memoryDescription: string;
  songTitle?: string;
  songArtist?: string;
  songYear?: number;
  photos?: { url: string; caption: string; year: number }[];
}

// Resolve the milestone whose linked song matches the current track; else first.
function resolveMilestone(
  patient: PatientDTO,
  track: RankedTrack | null
): MilestoneDTO | null {
  if (!patient.milestones || patient.milestones.length === 0) return null;
  if (track) {
    const t = track.title.toLowerCase();
    const bySong = patient.milestones.find(
      (m) =>
        m.songTitle &&
        (m.songTitle.toLowerCase().includes(t) ||
          t.includes(m.songTitle.toLowerCase()))
    );
    if (bySong) return bySong;
  }
  return patient.milestones[0];
}

export function MemoryStage({
  patient,
  track,
  targetBpm,
  onZoom,
}: MemoryStageProps) {
  const qc = useQueryClient();
  const [zoomPhoto, setZoomPhoto] = useState<{
    photo: PhotoDTO;
    milestone: MilestoneDTO;
  } | null>(null);
  const [attachOpen, setAttachOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsPlaying, setTtsPlaying] = useState(false);

  const matchedMilestone = resolveMilestone(patient, track);
  const photos = matchedMilestone?.photos ?? [];

  function openZoom(photo: PhotoDTO, milestone: MilestoneDTO) {
    setZoomPhoto({ photo, milestone });
    if (track) onZoom(track.id);
  }

  async function readAloud(text: string) {
    if (!text) return;
    const a = audioRef.current;
    if (ttsPlaying && a) {
      a.pause();
      a.currentTime = 0;
      return;
    }
    setTtsLoading(true);
    try {
      const res = await fetch("/api/ai/story-tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "Read-aloud failed");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      if (a) {
        if (a.src) URL.revokeObjectURL(a.src);
        a.src = url;
        a.onplay = () => setTtsPlaying(true);
        a.onended = () => setTtsPlaying(false);
        a.onpause = () => setTtsPlaying(false);
        await a.play();
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not read story aloud");
    } finally {
      setTtsLoading(false);
    }
  }

  const milestoneMutation = useMutation({
    mutationFn: async (body: MilestonePayload) => {
      const res = await fetch("/api/milestones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Failed to attach memory");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["patient", patient.id] });
      qc.invalidateQueries({
        queryKey: ["tracks", patient.id, targetBpm],
      });
      toast.success("Memory attached — it will appear in this lounge.");
      setAttachOpen(false);
    },
    onError: () => toast.error("Could not attach memory. Please try again."),
  });

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.08, ease: "easeOut" }}
      className="glass rounded-2xl p-5 sm:p-6 flex flex-col gap-4"
      aria-label="Archival memory stage"
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex flex-col gap-1">
          <span className="eyebrow">From their album</span>
          <h2 className="font-display text-xl md:text-2xl font-semibold leading-tight truncate text-foreground">
            {matchedMilestone?.title ?? "No memories yet"}
          </h2>
          {matchedMilestone && (
            <p className="text-xs text-muted-foreground">
              <span className="nums text-foreground/80 font-medium">
                {matchedMilestone.year}
              </span>
              {matchedMilestone.songTitle
                ? ` \u00b7 linked to \u201c${matchedMilestone.songTitle}\u201d`
                : ""}
            </p>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setAttachOpen(true)}
          aria-label="Attach a new memory"
          className="min-h-9 shrink-0 gap-1.5"
        >
          <ImagePlus className="size-4" aria-hidden /> Attach Memory
        </Button>
      </header>

      {/* Album-art tile grid */}
      {photos.length === 0 ? (
        <div className="rounded-xl photo-fallback p-8 text-center text-sm text-foreground/80 min-h-32 flex items-center justify-center">
          No photographs attached to this memory yet. Ask a caregiver to attach
          one.
        </div>
      ) : (
        <div
          className="grid grid-cols-2 sm:grid-cols-3 gap-3"
          role="list"
          aria-label="Archival photo grid"
        >
          {photos.map((photo) => (
            <ArchivalPhotoThumb
              key={photo.id}
              photo={photo}
              onClick={() =>
                matchedMilestone && openZoom(photo, matchedMilestone)
              }
            />
          ))}
        </div>
      )}

      {/* Memory description — editorial memoir block */}
      {matchedMilestone?.memoryDescription && (
        <div className="relative space-y-3 pl-4 sm:pl-5">
          <span
            aria-hidden
            className="absolute left-0 top-1 bottom-1 w-px"
            style={{
              background:
                "linear-gradient(180deg, transparent, color-mix(in oklch, var(--bordeaux) 50%, transparent), transparent)",
            }}
          />
          <Quote
            aria-hidden
            className="size-5 -ml-1 text-primary/40"
          />
          <p className="font-display italic text-base md:text-lg leading-relaxed text-foreground/90">
            {matchedMilestone.memoryDescription}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => readAloud(matchedMilestone.memoryDescription)}
            disabled={ttsLoading}
            className="min-h-9 gap-2"
            aria-label={
              ttsPlaying
                ? "Stop reading story aloud"
                : "Read story aloud for low-vision listeners"
            }
          >
            {ttsLoading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : ttsPlaying ? (
              <Square className="size-4" aria-hidden />
            ) : (
              <Volume2 className="size-4" aria-hidden />
            )}
            {ttsLoading
              ? "Preparing\u2026"
              : ttsPlaying
                ? "Stop"
                : "Read story aloud"}
          </Button>
          <audio ref={audioRef} className="hidden" />
        </div>
      )}

      {/* Zoom dialog */}
      <Dialog
        open={!!zoomPhoto}
        onOpenChange={(o) => !o && setZoomPhoto(null)}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {zoomPhoto?.milestone.title}
            </DialogTitle>
            <DialogDescription>
              <span className="nums">{zoomPhoto?.milestone.year}</span>
              {zoomPhoto?.photo.caption
                ? ` \u00b7 ${zoomPhoto.photo.caption}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg overflow-hidden bg-muted max-h-[55vh] flex items-center justify-center">
            {zoomPhoto && (
              <img
                src={zoomPhoto.photo.url}
                alt={
                  zoomPhoto.photo.caption ||
                  `Archival photograph from ${zoomPhoto.photo.year}`
                }
                className="archival-photo w-full h-full object-contain max-h-[55vh]"
              />
            )}
          </div>
          {zoomPhoto?.milestone.memoryDescription && (
            <p className="text-sm md:text-base text-muted-foreground italic leading-relaxed font-display">
              {zoomPhoto.milestone.memoryDescription}
            </p>
          )}
        </DialogContent>
      </Dialog>

      {/* Attach memory dialog */}
      <AttachMemoryDialog
        open={attachOpen}
        onOpenChange={setAttachOpen}
        patientId={patient.id}
        defaultSongTitle={track?.title}
        defaultSongArtist={track?.artist}
        defaultSongYear={track?.year}
        isPending={milestoneMutation.isPending}
        onSubmit={(body) => milestoneMutation.mutate(body)}
      />
    </motion.section>
  );
}

// ─── Album-art photo tile with onError → photo-fallback ───────────────────
function ArchivalPhotoThumb({
  photo,
  onClick,
}: {
  photo: PhotoDTO;
  onClick: () => void;
}) {
  const [broken, setBroken] = useState(false);

  return (
    <button
      type="button"
      role="listitem"
      onClick={onClick}
      aria-label={`Zoom photo${
        photo.caption ? `: ${photo.caption}` : ""
      } from ${photo.year}`}
      className="group relative aspect-square rounded-xl overflow-hidden bg-muted min-h-20 transition-transform hover:scale-[1.03] focus-visible:scale-[1.03] border border-border"
      style={{
        boxShadow: "0 8px 22px -12px rgba(0,0,0,0.35)",
      }}
    >
      {!broken ? (
        <img
          src={photo.url}
          alt={photo.caption || `Archival photograph from ${photo.year}`}
          className="archival-photo w-full h-full object-cover"
          onError={() => setBroken(true)}
        />
      ) : (
        <div className="absolute inset-0 photo-fallback flex items-center justify-center text-center p-2 text-xs text-foreground/85">
          <span className="flex flex-col items-center gap-1.5">
            <ImageIcon className="size-4 text-primary/70" aria-hidden />
            {photo.caption || "Archival photo"}
          </span>
        </div>
      )}
      {/* hover zoom affordance */}
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center p-2"
      >
        <span className="flex items-center gap-1 text-[10px] text-foreground">
          <ZoomIn className="size-3.5" aria-hidden /> Tap to enlarge
        </span>
      </div>
      <span
        className="absolute bottom-1.5 right-1.5 text-[10px] px-1.5 py-0.5 rounded nums text-white"
        style={{
          backgroundColor: "color-mix(in oklch, var(--ink) 70%, transparent)",
        }}
      >
        {photo.year}
      </span>
    </button>
  );
}

// ─── Attach Memory dialog form ─────────────────────────────────────────────
interface AttachMemoryDialogProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  patientId: string;
  defaultSongTitle?: string;
  defaultSongArtist?: string;
  defaultSongYear?: number;
  isPending: boolean;
  onSubmit: (body: MilestonePayload) => void;
}

function AttachMemoryDialog({
  open,
  onOpenChange,
  patientId,
  defaultSongTitle,
  defaultSongArtist,
  defaultSongYear,
  isPending,
  onSubmit,
}: AttachMemoryDialogProps) {
  const defaultYear = String(defaultSongYear ?? new Date().getFullYear() - 40);
  const [year, setYear] = useState<string>(defaultYear);
  const [title, setTitle] = useState("");
  const [memoryDescription, setMemoryDescription] = useState("");
  const [songTitle, setSongTitle] = useState(defaultSongTitle ?? "");
  const [songArtist, setSongArtist] = useState(defaultSongArtist ?? "");
  const [songYear, setSongYear] = useState(
    defaultSongYear ? String(defaultSongYear) : ""
  );
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoCaption, setPhotoCaption] = useState("");
  const [photoYear, setPhotoYear] = useState(year);

  function submit() {
    if (!title || !year) return;
    onSubmit({
      patientId,
      year: Number(year),
      title,
      memoryDescription,
      songTitle: songTitle || undefined,
      songArtist: songArtist || undefined,
      songYear: songYear ? Number(songYear) : undefined,
      photos: photoUrl
        ? [
            {
              url: photoUrl,
              caption: photoCaption,
              year: Number(photoYear || year),
            },
          ]
        : [],
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            Attach a Memory
          </DialogTitle>
          <DialogDescription>
            Pin a photograph and story to this listener&rsquo;s timeline.
            Caregiver-proxy consent.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 max-h-[60vh] overflow-y-auto scroll-warm pr-1">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="att-year">Year</Label>
              <Input
                id="att-year"
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="att-title">Title</Label>
              <Input
                id="att-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Summer in Pune"
              />
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="att-mem">Memory description</Label>
            <Textarea
              id="att-mem"
              value={memoryDescription}
              onChange={(e) => setMemoryDescription(e.target.value)}
              placeholder="She used to sit on the veranda every evening and..."
              rows={3}
            />
          </div>

          <div className="border-t border-border/40 pt-3 grid gap-2">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Linked song (optional)
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Input
                placeholder="Song title"
                value={songTitle}
                onChange={(e) => setSongTitle(e.target.value)}
                aria-label="Linked song title"
              />
              <Input
                placeholder="Artist"
                value={songArtist}
                onChange={(e) => setSongArtist(e.target.value)}
                aria-label="Linked song artist"
              />
            </div>
            <Input
              placeholder="Song year"
              value={songYear}
              onChange={(e) => setSongYear(e.target.value)}
              aria-label="Linked song year"
            />
          </div>

          <div className="border-t border-border/40 pt-3 grid gap-2">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Photo (optional)
            </p>
            <Input
              placeholder="Photo URL"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              aria-label="Photo URL"
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                placeholder="Caption"
                value={photoCaption}
                onChange={(e) => setPhotoCaption(e.target.value)}
                aria-label="Photo caption"
              />
              <Input
                placeholder="Photo year"
                value={photoYear}
                onChange={(e) => setPhotoYear(e.target.value)}
                aria-label="Photo year"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={submit}
            disabled={isPending || !title || !year}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {isPending ? "Attaching\u2026" : "Attach Memory"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
