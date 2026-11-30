"use client";

// Smaran — React hook wrapping the Iso-Principle acoustic deceleration engine.
//
// Drives React state from the engine's `onTick` listener (which the engine
// fires on each animation frame via requestAnimationFrame internally).
// See `src/lib/audio/iso-principle.ts` for the science + audio graph.

import { useCallback, useEffect, useRef, useState } from "react";
import { IsoPrincipleEngine } from "@/lib/audio/iso-principle";
import type { IsoConfig } from "@/lib/types/smaran";

export interface UseIsoPrincipleAudioReturn {
  /** Whether a deceleration session is currently producing sound. */
  isPlaying: boolean;
  /** Live decelerating tempo (BPM). 0 when idle. */
  currentBpm: number;
  /** 0..1 progress through the deceleration window. */
  progress: number;
  /** Begin a session. Must be called from a user gesture. */
  start: (config: IsoConfig) => void;
  /** Gracefully fade out and stop the current session. */
  stop: () => void;
  /** Live-retune the target BPM mid-session. */
  setTargetBpm: (bpm: number) => void;
}

/**
 * Hook exposing the Iso-Principle engine as React state + imperative actions.
 *
 * The engine instance is held in a ref (stable across renders). A single
 * `onTick` subscription is established on mount and torn down (with a final
 * `stop()`) on unmount.
 */
export function useIsoPrincipleAudio(): UseIsoPrincipleAudioReturn {
  const engineRef = useRef<IsoPrincipleEngine | null>(null);
  if (engineRef.current === null) {
    // Constructor is lazy (no AudioContext, no window access) — safe on SSR.
    engineRef.current = new IsoPrincipleEngine();
  }

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentBpm, setCurrentBpm] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    const unsubscribe = engine.onTick((state) => {
      setIsPlaying(state.isPlaying);
      setCurrentBpm(state.currentBpm);
      setProgress(state.progress);
    });

    return () => {
      unsubscribe();
      engine.stop();
    };
  }, []);

  const start = useCallback((config: IsoConfig) => {
    engineRef.current?.start(config);
  }, []);

  const stop = useCallback(() => {
    engineRef.current?.stop();
  }, []);

  const setTargetBpm = useCallback((bpm: number) => {
    engineRef.current?.setTargetBpm(bpm);
  }, []);

  return { isPlaying, currentBpm, progress, start, stop, setTargetBpm };
}
