"use client";

import { create } from "zustand";
import type { View } from "@/lib/types/smaran";

export type Role = "caregiver" | "doctor";
export type AppSection = "home" | "memories" | "clinical" | "reports";

interface SmaranState {
  view: View;
  role: Role;
  section: AppSection;
  activePatientId: string | null;
  targetBpm: number;
  mood: string | null;

  setView: (v: View) => void;
  setRole: (r: Role) => void;
  setSection: (s: AppSection) => void;
  setActivePatient: (id: string | null) => void;
  setTargetBpm: (bpm: number) => void;
  setMood: (m: string | null) => void;

  enterApp: (section?: AppSection) => void;
  enterAsPatient: (patientId: string) => void;
  enterAsDoctor: (patientId?: string) => void;
  enterIntake: () => void;
  exitToLanding: () => void;
}

export const useSmaranStore = create<SmaranState>((set) => ({
  view: "landing",
  role: "caregiver",
  section: "home",
  activePatientId: null,
  targetBpm: 60,
  mood: null,

  setView: (view) => set({ view }),
  setRole: (role) => set({ role }),
  setSection: (section) => set({ view: "app", section }),
  setActivePatient: (activePatientId) => set({ activePatientId }),
  setTargetBpm: (targetBpm) => set({ targetBpm }),
  setMood: (mood) => set({ mood }),

  enterApp: (section = "home") => set({ view: "app", section }),
  enterAsPatient: (patientId) =>
    set({ view: "lounge", activePatientId: patientId, mood: null }),
  enterAsDoctor: (patientId) =>
    set((s) => ({
      view: "app",
      section: "home",
      role: "doctor",
      activePatientId: patientId ?? s.activePatientId ?? null,
    })),
  enterIntake: () => set({ view: "intake" }),
  exitToLanding: () => set({ view: "landing", mood: null }),
}));
