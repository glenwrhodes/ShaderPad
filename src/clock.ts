// Shader Pad — © 2026 Tiny Moosh Games Inc.
// The value fed to uTime: seconds since the clock was created.

export interface Clock {
  /** Seconds elapsed at `now` (a performance.now()/rAF timestamp in ms). Never negative. */
  seconds(now: number): number;
}

export function createClock(startMs: number): Clock {
  return {
    seconds(now: number): number {
      return Math.max(0, (now - startMs) / 1000);
    },
  };
}
