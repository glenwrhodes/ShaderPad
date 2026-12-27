// Shader Pad — © 2026 Tiny Moosh Games Inc.
// The preset shaders, in picker order. The first one is shown when the page opens.

import { clouds } from "./clouds";
import { gradient } from "./gradient";
import { mandelbrot } from "./mandelbrot";
import { plasma } from "./plasma";
import { ripples } from "./ripples";
import { sphere } from "./sphere";
import { starfield } from "./starfield";
import { truchet } from "./truchet";
import { tunnel } from "./tunnel";
import { voronoi } from "./voronoi";

export interface Preset {
  /** Stable key, used by the picker and window.shaderPad.loadPreset. */
  id: string;
  /** Label shown in the picker. */
  name: string;
  /** The code that goes in the editor (the header is added automatically). */
  source: string;
}

export const PRESETS: readonly Preset[] = [
  gradient,
  plasma,
  ripples,
  sphere,
  mandelbrot,
  voronoi,
  clouds,
  tunnel,
  starfield,
  truchet,
];

export function findPreset(id: string): Preset | undefined {
  return PRESETS.find((p) => p.id === id);
}
