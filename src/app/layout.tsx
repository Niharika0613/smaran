import type { Metadata } from "next";
import { Fraunces, Inter, Noto_Serif_Devanagari } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Providers } from "@/components/providers";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
  axes: ["opsz"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const devanagari = Noto_Serif_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Smaran (स्मरण) — Explainable Memory-Care Platform",
  description:
    "Non-pharmacological reminiscence therapy for dementia & Alzheimer's. Music-anchored autobiographical recall, iso-principle acoustic deceleration for sundowning, and explainable clinical decision support. Caregiver-proxy consent model.",
  keywords: [
    "Smaran",
    "dementia",
    "Alzheimer's",
    "reminiscence therapy",
    "iso-principle",
    "sundowning",
    "music therapy",
    "caregiver",
    "MMSE",
  ],
  authors: [{ name: "Smaran" }],
  icons: { icon: "/logo.svg" },
  openGraph: {
    title: "Smaran (स्मरण) — Explainable Memory-Care Platform",
    description:
      "Drug-free reminiscence therapy for dementia: era-filtered music, photo anchoring, iso-principle acoustic deceleration.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${fraunces.variable} ${inter.variable} ${devanagari.variable} antialiased bg-background text-foreground`}
      >
        <Providers>{children}</Providers>
        <Toaster />
      </body>
    </html>
  );
}
