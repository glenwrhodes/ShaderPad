// Shader Pad — © 2026 Tiny Moosh Games Inc.
// Frames per second, averaged over the last second of frame timestamps.

export interface FpsMeter {
  /** Record a frame drawn at `now` (ms). */
  tick(now: number): void;
  /** Average frame rate over the window; 0 until two frames have been seen. */
  fps(): number;
}

export function createFpsMeter(windowMs = 1000): FpsMeter {
  const times: number[] = [];
  return {
    tick(now: number): void {
      times.push(now);
      while (times.length > 2 && now - times[0] > windowMs) times.shift();
    },
    fps(): number {
      if (times.length < 2) return 0;
      const span = times[times.length - 1] - times[0];
      return span > 0 ? ((times.length - 1) * 1000) / span : 0;
    },
  };
}
