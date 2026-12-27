// Shader Pad — © 2026 Tiny Moosh Games Inc.
import type { Preset } from "./index";

export const starfield: Preset = {
  id: "starfield",
  name: "Starfield",
  source: `// Starfield: four layers of stars, one per grid cell.
// Each layer zooms in from afar, so stars fly outwards.
float random(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5);
}

void main() {
  vec2 uv = 2.0 * gl_FragCoord.xy - uResolution;
  uv /= uResolution.y;
  uv.x -= 0.45; // fly towards a point right of the pane

  vec3 color = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    float depth = fract(float(i) * 0.25 + uTime * 0.08);
    float fade = depth * smoothstep(1.0, 0.85, depth);
    vec2 p = uv * mix(24.0, 1.5, depth) + float(i) * 13.7;

    vec2 cell = floor(p);
    vec2 jitter = vec2(random(cell), random(cell + 5.0));
    float d = length(fract(p) - 0.25 - 0.5 * jitter);
    float bright = random(cell + 9.0);
    float star = bright * 0.03 / d;
    star *= smoothstep(0.25, 0.02, d); // stay in the cell
    vec3 tint = vec3(0.8 + 0.2 * bright, 0.9, 1.0);
    color += star * fade * tint;
  }
  fragColor = vec4(color, 1.0);
}
`,
};
