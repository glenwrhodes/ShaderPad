// Shader Pad — © 2026 Tiny Moosh Games Inc.
import type { Preset } from "./index";

export const ripples: Preset = {
  id: "ripples",
  name: "Mouse ripples",
  source: `// Ripples: rings of water spread out from the mouse.
// Hold the button for bigger, faster waves.
void main() {
  vec2 p = gl_FragCoord.xy / uResolution.y;
  vec2 m = uMouse.xy / uResolution.y;
  float d = length(p - m);

  float push = uMouse.z; // 1 while the button is held
  float speed = 3.0 + 3.0 * push;
  float wave = sin(d * 40.0 - uTime * speed);
  float fade = exp(-d * 3.0);
  float h = wave * fade * (1.0 + push);

  vec3 deep = vec3(0.02, 0.10, 0.22);
  vec3 crest = vec3(0.30, 0.75, 1.00);
  float k = clamp(0.5 + 0.4 * h, 0.0, 1.0);
  vec3 color = mix(deep, crest, k);

  // Bright glints on the tops of the waves.
  float glint = smoothstep(0.85, 1.0, wave) * fade;
  color += glint * (0.3 + 0.5 * push);
  fragColor = vec4(color, 1.0);
}
`,
};
