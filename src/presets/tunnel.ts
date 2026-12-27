// Shader Pad — © 2026 Tiny Moosh Games Inc.
import type { Preset } from "./index";

export const tunnel: Preset = {
  id: "tunnel",
  name: "Tunnel",
  source: `// Tunnel: turn each pixel into an angle around the centre
// and a depth (1 / distance): a checkerboard on a tube.
void main() {
  vec2 uv = 2.0 * gl_FragCoord.xy - uResolution;
  uv /= uResolution.y;
  uv.x -= 0.45; // centre it right of the code pane

  float angle = atan(uv.y, uv.x) / 6.2832; // -0.5..0.5
  float r = length(uv);
  float depth = 0.5 / r; // grows towards the centre

  vec2 tex = vec2(angle * 12.0, depth);
  tex.x += uTime * 0.25; // twist
  tex.y += uTime * 1.5;  // fly forwards

  float check = mod(floor(tex.x) + floor(tex.y), 2.0);
  vec3 dark = vec3(0.12, 0.05, 0.3);
  vec3 color = mix(dark, vec3(1.0, 0.35, 0.7), check);
  color *= smoothstep(0.0, 0.7, r); // far end fades out
  fragColor = vec4(color, 1.0);
}
`,
};
