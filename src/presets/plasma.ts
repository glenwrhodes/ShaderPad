// Shader Pad — © 2026 Tiny Moosh Games Inc.
import type { Preset } from "./index";

export const plasma: Preset = {
  id: "plasma",
  name: "Plasma",
  source: `// Plasma: four sine waves added together, then
// coloured with a cosine palette that drifts over time.
void main() {
  // Centred: y runs -1..1 whatever the window shape.
  vec2 p = 2.0 * gl_FragCoord.xy - uResolution;
  p /= uResolution.y;
  float t = uTime * 0.6;

  float v = sin(p.x * 3.0 + t);
  v += sin(p.y * 2.4 + t * 0.8);
  v += sin((p.x + p.y) * 2.5 + t * 1.3);
  v += sin(length(p * 3.0 + vec2(sin(t), cos(t))) * 2.0);
  v *= 0.25; // back to about -1..1

  vec3 shift = vec3(0.0, 0.33, 0.67);
  vec3 color = 0.5 + 0.5 * cos(6.2832 * (v + shift) + t);
  fragColor = vec4(color, 1.0);
}
`,
};
