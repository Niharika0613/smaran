// Smaran — Iso-Principle acoustic deceleration engine.
//
// The Iso-Principle: a dementia patient in evening sundowning agitation
// (heart rate elevated, ~75 BPM) is NOT started at calm music. They are
// started at their current agitated tempo and the soundscape is gradually
// decelerated over 15–20 minutes toward resting heart rate (~58–60 BPM).
// This drug-free acoustic entrainment calms the patient.
//
// This file is a pure client-side Web Audio API engine. No server, no SDK.
// It is imported by `src/hooks/use-iso-principle-audio.ts`.

import type { IsoConfig } from "@/lib/types/smaran";

/** State snapshot pushed to listeners on every animation frame. */
export interface IsoTickState {
  /** Live decelerating tempo (BPM). */
  currentBpm: number;
  /** 0..1 progress through the deceleration window. */
  progress: number;
  /** Whether the engine is currently producing sound. */
  isPlaying: boolean;
}

/** Listener callback registered via `onTick`. */
export type IsoTickListener = (state: IsoTickState) => void;

// --- math helpers ---------------------------------------------------------

/** Gentle ease-out: starts fast, settles softly toward target (resting BPM). */
function easeOutCubic(t: number): number {
  const x = t < 0 ? 0 : t > 1 ? 1 : t;
  return 1 - Math.pow(1 - x, 3);
}

/** SSR / non-browser guard. */
function hasWindow(): boolean {
  return typeof window !== "undefined";
}

/** Resolve the AudioContext constructor with the legacy webkit fallback. */
function getAudioContextCtor(): typeof AudioContext | undefined {
  if (!hasWindow()) return undefined;
  const w = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return w.AudioContext || w.webkitAudioContext;
}

// --- engine ---------------------------------------------------------------

/**
 * Low-level Web Audio engine implementing the Iso-Principle deceleration
 * protocol. Construct freely (lazy — no AudioContext is created until
 * `start()` is invoked from a user gesture).
 */
export class IsoPrincipleEngine {
  // AudioContext + master bus
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private lowpass: BiquadFilterNode | null = null;

  // Drone layer: 3 detuned oscillators + per-osc gains
  private droneOscs: OscillatorNode[] = [];
  private droneGains: GainNode[] = [];

  // Binaural entrainment layer (hard-panned L/R)
  private binauralLOsc: OscillatorNode | null = null;
  private binauralROsc: OscillatorNode | null = null;
  private binauralLGain: GainNode | null = null;
  private binauralRGain: GainNode | null = null;
  private panL: StereoPannerNode | null = null;
  private panR: StereoPannerNode | null = null;

  // Audible tempo pulse scheduler
  private pulseTimerId: ReturnType<typeof setTimeout> | null = null;

  // State + timing
  private config: IsoConfig | null = null;
  private running = false;
  private startTime = 0; // performance.now() ms at start
  private durationMs = 0;
  private currentBpm = 0;
  private startBpm = 0;
  private targetBpm = 0;

  // Listeners + rAF
  private listeners = new Set<IsoTickListener>();
  private rafId: number | null = null;

  // Pending graceful-fade teardown timer (so a later start() can cancel it)
  private pendingFadeTimer: ReturnType<typeof setTimeout> | null = null;

  /** Lazy; does NOT touch the AudioContext. Safe on SSR. */
  constructor() {
    // intentionally empty
  }

  /**
   * Begin a deceleration session. Must be called from a user gesture so the
   * browser will allow AudioContext to start in the "running" state.
   */
  start(config: IsoConfig): void {
    if (!hasWindow()) return;

    // Hard reset any prior session synchronously before building a new graph.
    this.dispose();

    const Ctor = getAudioContextCtor();
    if (!Ctor) return;

    const ctx = new Ctor();
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {
        /* ignore — user gesture may not have propagated yet */
      });
    }
    this.ctx = ctx;

    this.config = config;
    this.startBpm = config.startBpm;
    this.targetBpm = config.targetBpm;
    this.currentBpm = config.startBpm;
    this.durationMs = Math.max(1, config.durationMin * 60 * 1000);

    const now = ctx.currentTime;

    // --- Master bus: gain fades in 0.0001 -> 0.18 over 3s ---
    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0001, now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.18, now + 3);
    this.masterGain.connect(ctx.destination);

    // --- Lowpass safeguard: starts at rolloffHz (e.g. 450Hz during
    // agitation) and opens up linearly to ~2000Hz over the session as the
    // patient calms. Blocks startling sharp treble early on.
    this.lowpass = ctx.createBiquadFilter();
    this.lowpass.type = "lowpass";
    this.lowpass.Q.value = 0.7;
    this.lowpass.frequency.setValueAtTime(config.rolloffHz, now);
    this.lowpass.frequency.linearRampToValueAtTime(
      2000,
      now + config.durationMin * 60,
    );
    this.lowpass.connect(this.masterGain);

    // --- Drone layer: 3 detuned oscillators at base, base*1.5, base*2 ---
    const droneFreqs = [
      config.baseFrequency,
      config.baseFrequency * 1.5,
      config.baseFrequency * 2,
    ];
    const droneGains = [0.08, 0.05, 0.04]; // low individual gains, summed
    const droneDetune = [0, 4, -4]; // +/- 4 cents
    const droneTypes: OscillatorType[] = ["sine", "triangle", "sine"];
    for (let i = 0; i < droneFreqs.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = droneTypes[i];
      osc.frequency.setValueAtTime(droneFreqs[i], now);
      osc.detune.setValueAtTime(droneDetune[i], now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(droneGains[i], now);
      osc.connect(g);
      g.connect(this.lowpass);
      osc.start(now);
      this.droneOscs.push(osc);
      this.droneGains.push(g);
    }

    // --- Binaural entrainment: hard L/R panned carriers producing a beat
    // at binauralHz (theta band, default 7Hz for calm). Low gain ~0.05.
    this.binauralLOsc = ctx.createOscillator();
    this.binauralROsc = ctx.createOscillator();
    this.binauralLOsc.type = "sine";
    this.binauralROsc.type = "sine";
    this.binauralLOsc.frequency.setValueAtTime(config.baseFrequency, now);
    this.binauralROsc.frequency.setValueAtTime(
      config.baseFrequency + config.binauralHz,
      now,
    );

    this.binauralLGain = ctx.createGain();
    this.binauralRGain = ctx.createGain();
    this.binauralLGain.gain.setValueAtTime(0.05, now);
    this.binauralRGain.gain.setValueAtTime(0.05, now);

    this.panL = ctx.createStereoPanner();
    this.panL.pan.setValueAtTime(-1, now); // hard left
    this.panR = ctx.createStereoPanner();
    this.panR.pan.setValueAtTime(1, now); // hard right

    this.binauralLOsc.connect(this.binauralLGain);
    this.binauralLGain.connect(this.panL);
    this.panL.connect(this.lowpass);

    this.binauralROsc.connect(this.binauralRGain);
    this.binauralRGain.connect(this.panR);
    this.panR.connect(this.lowpass);

    this.binauralLOsc.start(now);
    this.binauralROsc.start(now);

    // --- State + scheduling ---
    this.startTime = performance.now();
    this.running = true;

    // Start the audible-pulse re-arming scheduler and the rAF tick loop.
    this.scheduleNextPulse(0);
    this.startRafLoop();

    this.notify();
  }

  /**
   * Gracefully stop: fade master gain out over 2s, then tear down the graph
   * and close the AudioContext.
   */
  stop(): void {
    if (!hasWindow()) {
      this.running = false;
      this.dispose();
      this.notify();
      return;
    }
    if (!this.ctx) {
      // Already disposed / never started.
      return;
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const fadeSec = 2;

    // Fade master gain to silence.
    if (this.masterGain) {
      try {
        this.masterGain.gain.cancelScheduledValues(now);
        const cur = Math.max(0.0001, this.masterGain.gain.value);
        this.masterGain.gain.setValueAtTime(cur, now);
        this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      } catch {
        /* ignore */
      }
    }

    // Stop long-running oscillators just after the fade completes so their
    // output is already silent.
    const sustained: OscillatorNode[] = [
      ...this.droneOscs,
      this.binauralLOsc,
      this.binauralROsc,
    ].filter((o): o is OscillatorNode => o !== null);
    for (const osc of sustained) {
      try {
        osc.stop(now + fadeSec + 0.05);
      } catch {
        /* already stopped */
      }
    }

    // Stop scheduling new pulses + rAF immediately.
    if (this.pulseTimerId !== null) {
      clearTimeout(this.pulseTimerId);
      this.pulseTimerId = null;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    this.running = false;

    // After the fade, fully dispose. A subsequent start() will cancel this
    // timer and dispose synchronously instead.
    if (this.pendingFadeTimer !== null) {
      clearTimeout(this.pendingFadeTimer);
    }
    this.pendingFadeTimer = setTimeout(() => {
      this.pendingFadeTimer = null;
      this.dispose();
    }, (fadeSec + 0.1) * 1000);

    this.notify();
  }

  /**
   * Live-retune the target BPM mid-session. The deceleration curve continues
   * from the current progress toward the new target. Useful when a clinician
   * adjusts the goal from the vitals simulator.
   */
  setTargetBpm(bpm: number): void {
    if (!hasWindow()) return;
    this.targetBpm = bpm;
    // currentBpm will be recomputed on the next rAF tick using the new target.
  }

  /** Live decelerating tempo. Returns 0 when idle (SSR or before start). */
  getCurrentBpm(): number {
    return this.currentBpm;
  }

  /** 0..1 progress through the deceleration window. */
  getProgress(): number {
    if (!this.running || this.durationMs <= 0) return 0;
    const elapsed = performance.now() - this.startTime;
    if (elapsed <= 0) return 0;
    if (elapsed >= this.durationMs) return 1;
    return elapsed / this.durationMs;
  }

  /**
   * Register a listener fired on each animation frame while the engine runs.
   * Returns an unsubscribe function. The listener is also invoked once
   * immediately with the current snapshot so subscribers can render without
   * waiting for the next frame.
   */
  onTick(cb: IsoTickListener): () => void {
    if (!hasWindow()) {
      return () => {
        /* no-op */
      };
    }
    this.listeners.add(cb);
    cb(this.snapshot());
    return () => {
      this.listeners.delete(cb);
    };
  }

  // --- internals ----------------------------------------------------------

  private snapshot(): IsoTickState {
    return {
      currentBpm: this.currentBpm,
      progress: this.getProgress(),
      isPlaying: this.running,
    };
  }

  private notify(): void {
    if (this.listeners.size === 0) return;
    const snap = this.snapshot();
    this.listeners.forEach((cb) => {
      try {
        cb(snap);
      } catch {
        /* listener threw — ignore, keep engine alive */
      }
    });
  }

  private startRafLoop(): void {
    const loop = () => {
      if (!this.running) {
        this.rafId = null;
        return;
      }
      this.updateState();
      this.notify();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  /** Recompute currentBpm from wall-clock progress using easeOutCubic. */
  private updateState(): void {
    if (!this.config) return;
    const elapsed = performance.now() - this.startTime;
    const raw = Math.min(1, Math.max(0, elapsed / this.durationMs));
    const eased = easeOutCubic(raw);
    this.currentBpm =
      this.startBpm + (this.targetBpm - this.startBpm) * eased;
  }

  /**
   * Re-arming pulse scheduler. Each tick:
   *   - fires a short bell/pluck tone scheduled at AudioContext.currentTime
   *   - recomputes the next interval from the live currentBpm (60/bpm)
   * The interval therefore decelerates as currentBpm drops.
   */
  private scheduleNextPulse(delayMs: number): void {
    if (!hasWindow() || !this.running) return;
    this.pulseTimerId = setTimeout(() => {
      this.pulseTimerId = null;
      if (!this.running || !this.ctx) return;
      this.firePulse();
      // Recompute interval from the live (decelerating) currentBpm.
      const bpm = Math.max(1, this.currentBpm);
      const nextIntervalMs = (60 / bpm) * 1000;
      this.scheduleNextPulse(nextIntervalMs);
    }, Math.max(0, delayMs));
  }

  /** One bell/pluck tone: inharmonic carrier + ADSR gain envelope. */
  private firePulse(): void {
    if (!this.ctx || !this.masterGain || !this.config) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    // Pleasant inharmonic partial above the drone.
    osc.frequency.setValueAtTime(this.config.baseFrequency * 3.01, t0);

    // ADSR: attack 0.005s, decay 0.12s, sustain 0, release 0.2s.
    const attack = 0.005;
    const decay = 0.12;
    const release = 0.2;
    const peak = 0.25;
    const sustainLevel = 0.0001; // sustain ~0 (one-shot pluck)

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(peak, t0 + attack);
    env.gain.exponentialRampToValueAtTime(
      sustainLevel,
      t0 + attack + decay,
    );
    env.gain.exponentialRampToValueAtTime(
      0.0001,
      t0 + attack + decay + release,
    );

    osc.connect(env);
    env.connect(this.masterGain);

    const stopAt = t0 + attack + decay + release + 0.05;
    osc.start(t0);
    osc.stop(stopAt);
    osc.onended = () => {
      try {
        osc.disconnect();
      } catch {
        /* ignore */
      }
      try {
        env.disconnect();
      } catch {
        /* ignore */
      }
    };
  }

  /**
   * Synchronous, idempotent teardown: cancel all timers + rAF, disconnect
   * every node, close the AudioContext. Safe to call multiple times.
   */
  private dispose(): void {
    if (this.pulseTimerId !== null) {
      clearTimeout(this.pulseTimerId);
      this.pulseTimerId = null;
    }
    if (this.pendingFadeTimer !== null) {
      clearTimeout(this.pendingFadeTimer);
      this.pendingFadeTimer = null;
    }
    if (this.rafId !== null && hasWindow()) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    this.teardownAudioGraph();

    if (this.ctx) {
      const c = this.ctx;
      this.ctx = null;
      try {
        void c.close();
      } catch {
        /* already closed */
      }
    }

    this.running = false;
    this.config = null;
    this.currentBpm = 0;
    this.durationMs = 0;
    this.startTime = 0;
  }

  /** Disconnect (but do not close) all audio nodes; reset graph arrays. */
  private teardownAudioGraph(): void {
    for (const g of this.droneGains) {
      try {
        g.disconnect();
      } catch {
        /* ignore */
      }
    }
    for (const osc of this.droneOscs) {
      try {
        osc.disconnect();
      } catch {
        /* ignore */
      }
    }
    if (this.binauralLGain) {
      try {
        this.binauralLGain.disconnect();
      } catch {
        /* ignore */
      }
    }
    if (this.binauralRGain) {
      try {
        this.binauralRGain.disconnect();
      } catch {
        /* ignore */
      }
    }
    if (this.binauralLOsc) {
      try {
        this.binauralLOsc.disconnect();
      } catch {
        /* ignore */
      }
    }
    if (this.binauralROsc) {
      try {
        this.binauralROsc.disconnect();
      } catch {
        /* ignore */
      }
    }
    if (this.panL) {
      try {
        this.panL.disconnect();
      } catch {
        /* ignore */
      }
    }
    if (this.panR) {
      try {
        this.panR.disconnect();
      } catch {
        /* ignore */
      }
    }
    if (this.lowpass) {
      try {
        this.lowpass.disconnect();
      } catch {
        /* ignore */
      }
    }
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        /* ignore */
      }
    }

    this.droneOscs = [];
    this.droneGains = [];
    this.binauralLOsc = null;
    this.binauralROsc = null;
    this.binauralLGain = null;
    this.binauralRGain = null;
    this.panL = null;
    this.panR = null;
    this.lowpass = null;
    this.masterGain = null;
  }
}
