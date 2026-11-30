"use client";

import { motion, AnimatePresence } from "framer-motion";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LoungeTopBarProps {
  patientName: string;
  isPlaying: boolean;
  onExit: () => void;
}

export function LoungeTopBar({
  patientName,
  isPlaying,
  onExit,
}: LoungeTopBarProps) {
  return (
    <header
      className="sticky top-0 z-30 glass-strong px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-3 border-b border-border/60"
      role="banner"
    >
      {/* Brand + listener */}
      <div className="flex items-center gap-3 min-w-0">
        <img
          src="/smaran-icon.png"
          alt="Smaran Logo"
          className="size-8 rounded-lg object-contain shadow-sm"
        />
        <div className="flex items-baseline gap-2 whitespace-nowrap">
          <span className="font-display text-2xl md:text-[1.75rem] font-semibold tracking-tight text-foreground leading-none">
            Smaran
          </span>
          <span
            className="font-deva text-base md:text-lg text-primary/85 deva-glow"
            aria-hidden
          >
            स्मरण
          </span>
        </div>
        <div aria-hidden className="hidden md:block grad-line-v h-6" />
        <span className="hidden md:inline text-sm text-muted-foreground truncate">
          Listening with{" "}
          <span className="text-foreground font-medium font-display">
            {patientName}
          </span>
        </span>
      </div>

      {/* Live status + exit */}
      <div className="flex items-center gap-3 md:gap-4">
        <AnimatePresence>
          {isPlaying && (
            <motion.div
              key="live"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.3 }}
              className="hidden sm:flex items-center gap-2 text-xs"
              aria-live="polite"
            >
              <span
                className="live-pulse rounded-full h-2 w-2"
                style={{ background: "var(--bordeaux)" }}
                aria-hidden
              />
              <span className="text-foreground/90 font-medium tracking-wide">
                Evening Calm
              </span>
              <span className="text-muted-foreground/80">
                &mdash; iso-principle active
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        <Button
          variant="ghost"
          size="sm"
          onClick={onExit}
          aria-label="Exit to landing"
          className="text-foreground hover:text-primary hover:bg-accent/40 min-h-11 gap-1.5"
        >
          <LogOut className="size-4" aria-hidden /> Exit
        </Button>
      </div>
    </header>
  );
}
