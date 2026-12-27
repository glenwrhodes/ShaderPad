// Shader Pad — © 2026 Tiny Moosh Games Inc.
// The value fed to uTime: seconds since the clock started, which can be paused, resumed
// and reset. All times are performance.now()/rAF timestamps in milliseconds.

export interface Clock {
  /** Seconds at `now`. Frozen while paused; never negative. */
  seconds(now: number): number;
  /** Freeze time at `now` (no-op if already paused). */
  pause(now: number): void;
  /** Carry on from where it was frozen, without a jump (no-op if running). */
  resume(now: number): void;
  /** Back to zero at `now`; stays paused if it was paused. */
  reset(now: number): void;
  readonly paused: boolean;
}

export function createClock(startMs: number): Clock {
  let start = startMs;
  let pausedAt: number | null = null;
  return {
    seconds(now: number): number {
      return Math.max(0, ((pausedAt ?? now) - start) / 1000);
    },
    pause(now: number): void {
      if (pausedAt === null) pausedAt = now;
    },
    resume(now: number): void {
      if (pausedAt === null) return;
      start += now - pausedAt; // skip the time spent paused
      pausedAt = null;
    },
    reset(now: number): void {
      start = now;
      if (pausedAt !== null) pausedAt = now;
    },
    get paused(): boolean {
      return pausedAt !== null;
    },
  };
}
