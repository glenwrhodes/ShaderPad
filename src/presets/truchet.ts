// Shader Pad — © 2026 Tiny Moosh Games Inc.
import type { Preset } from "./index";

export const truchet: Preset = {
  id: "truchet",
  name: "Truchet tiles",
  source: `// Truchet tiles: each square holds two quarter-circle
// arcs, turned one of two ways at random, so they join
// into paths. Each tile re-rolls now and then.
float random(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5);
}

void main() {
  vec2 p = 8.0 * gl_FragCoord.xy / uResolution.y;
  p += uTime * vec2(0.3, 0.1); // slow drift
  vec2 cell = floor(p);
  vec2 f = fract(p) - 0.5;

  float tick = floor(uTime * 0.5 + random(cell));
  if (random(cell + tick) < 0.5) f.x = -f.x; // turn it

  // Distance to the nearer arc; arcs centre on two corners.
  float d = abs(length(f - 0.5) - 0.5);
  d = min(d, abs(length(f + 0.5) - 0.5));
  float band = smoothstep(0.13, 0.09, d);

  vec3 bg = vec3(0.05, 0.06, 0.1);
  float hue = 0.25 * (p.x + p.y) + uTime;
  vec3 ink = 0.6 + 0.4 * cos(hue + vec3(0, 2, 4));
  fragColor = vec4(mix(bg, ink, band), 1.0);
}
`,
};
