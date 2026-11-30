"use client";

import dynamic from "next/dynamic";
import { useSmaranStore } from "@/lib/store/smaran-store";
import { LandingView } from "@/components/views/landing/landing-view";
import { AppShell } from "@/components/smaran/app-shell";

const PatientLounge = dynamic(
  () =>
    import("@/components/views/lounge/patient-lounge").then(
      (m) => m.PatientLounge
    ),
  { ssr: false }
);
const IntakeView = dynamic(
  () =>
    import("@/components/views/intake/intake-view").then((m) => m.IntakeView),
  { ssr: false }
);

export default function Home() {
  const view = useSmaranStore((s) => s.view);

  if (view === "lounge") return <PatientLounge />;
  if (view === "intake") return <IntakeView />;
  if (view === "app" || view === "portal") return <AppShell />;
  return <LandingView />;
}
