"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { Plus, Sparkles, User, FileText } from "lucide-react";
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
import type { PatientDTO, PhysicianNoteDTO } from "@/lib/types/smaran";

interface NotesTabProps {
  patient: PatientDTO;
}

export function NotesTab({ patient }: NotesTabProps) {
  const qc = useQueryClient();
  const [author, setAuthor] = useState("");
  const [content, setContent] = useState("");
  const [source, setSource] = useState<"manual" | "ai-assist">("manual");

  const notes = useMemo(
    () =>
      [...patient.physicianNotes].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
    [patient.physicianNotes]
  );

  const noteMutation = useMutation({
    mutationFn: async () => {
      const authorVal = author.trim();
      const contentVal = content.trim();
      if (!authorVal) throw new Error("Author is required");
      if (!contentVal) throw new Error("Note content is required");
      const res = await fetch("/api/clinical/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: patient.id,
          author: authorVal,
          content: contentVal,
          source,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "Failed to save note");
      }
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["patient", patient.id] });
      toast.success("Clinical note saved");
      setAuthor("");
      setContent("");
      setSource("manual");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const aiDraftMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/ai/physician-note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId: patient.id }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "AI draft failed");
      }
      return (await res.json()) as { note: string; author: string };
    },
    onSuccess: (data) => {
      setContent(data.note);
      if (!author.trim()) setAuthor(data.author);
      setSource("ai-assist");
      toast.success("AI draft ready — review and save.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    noteMutation.mutate();
  };

  return (
    <section aria-label="Clinical notes" className="space-y-6">
      {/* ── Notes List ────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <FileText className="size-4 text-primary" aria-hidden="true" />
              <CardTitle className="font-display text-lg">
                Physician Notes
              </CardTitle>
              <Badge variant="outline" className="ml-1">
                {notes.length} note{notes.length === 1 ? "" : "s"}
              </Badge>
            </div>
            <CardDescription>
              Audit-trailed narrative observations — newest first.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {notes.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
                No clinical notes recorded yet for {patient.name}.
              </div>
            ) : (
              <ul className="space-y-4">
                {(notes as PhysicianNoteDTO[]).map((n, idx) => {
                  const isAi = n.source === "ai-assist";
                  return (
                    <li key={n.id}>
                      {idx > 0 && <Separator className="mb-4" />}
                      <article>
                        <header className="flex flex-wrap items-baseline justify-between gap-2">
                          <div className="flex items-baseline gap-2">
                            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                              <User
                                className="size-3.5 text-muted-foreground"
                                aria-hidden="true"
                              />
                              {n.author}
                            </span>
                            <Badge
                              variant={isAi ? "default" : "outline"}
                              className={
                                isAi
                                  ? "bg-amber-600 text-white"
                                  : "text-muted-foreground"
                              }
                            >
                              {isAi ? "AI assist" : "Manual"}
                            </Badge>
                          </div>
                          <time
                            dateTime={n.date}
                            className="text-xs text-muted-foreground"
                          >
                            {format(parseISO(n.date), "MMM d, yyyy · HH:mm")}
                          </time>
                        </header>
                        <p className="mt-1.5 max-w-prose whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                          {n.content}
                        </p>
                      </article>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Add Note Form ─────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.08 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="font-display text-lg">
              Add Clinical Note
            </CardTitle>
            <CardDescription>
              Add a timestamped narrative observation to the patient record.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit}
              className="space-y-4"
              aria-label="Add clinical note form"
            >
              <div className="space-y-1.5">
                <Label htmlFor="note-author">Author</Label>
                <Input
                  id="note-author"
                  type="text"
                  placeholder="e.g. Dr. Iyer, Caregiver R. Mehta"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  required
                  aria-required="true"
                  autoComplete="off"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="note-content">Note content</Label>
                <Textarea
                  id="note-content"
                  rows={5}
                  placeholder="Observation, intervention response, behavioral context, follow-up plan…"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  required
                  aria-required="true"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => aiDraftMutation.mutate()}
                  disabled={aiDraftMutation.isPending}
                  className="min-h-11 gap-2"
                  aria-label="Draft a clinical note with AI Assist"
                >
                  <Sparkles className="size-4" aria-hidden="true" />
                  {aiDraftMutation.isPending ? "Drafting…" : "Draft with AI Assist"}
                </Button>
                <Button
                  type="submit"
                  className={cn("min-h-11 px-5")}
                  disabled={noteMutation.isPending}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  {noteMutation.isPending ? "Saving…" : "Save Note"}
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {source === "ai-assist" ? (
                  <>
                    Draft prepared by <span className="font-medium">Smaran AI Assist</span> from real session telemetry — review, edit, then save. Filed as an AI-assist note.
                  </>
                ) : (
                  <>
                    Notes you write are saved as <span className="font-medium">manual</span>. Use AI Assist to draft a grounded observation from the patient&apos;s session telemetry.
                  </>
                )}
              </p>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </section>
  );
}
