// Shader Pad — © 2026 Tiny Moosh Games Inc.
import type { Preset } from "./index";

export const gradient: Preset = {
  id: "gradient",
  name: "Gradient",
  source: `// Red grows to the right, green grows upwards, slow waves
// drift the colours, and a soft glow follows the mouse.
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec3 base = vec3(uv.x, uv.y, 0.0);

  vec3 speed = vec3(0.30, 0.23, 0.37);
  vec3 phase = vec3(uv.x, uv.y, uv.x + uv.y) * 3.1416;
  phase += vec3(0.0, 2.1, 4.2); // offset each colour
  vec3 wave = 0.5 + 0.5 * sin(uTime * speed + phase);

  float waveAmount = 0.55;
  vec3 color = mix(base, wave, waveAmount);

  // Glow at the mouse; holding the button brightens it.
  vec2 toMouse = gl_FragCoord.xy - uMouse.xy;
  float d = length(toMouse) / uResolution.y;
  float glow = exp(-40.0 * d * d) * (0.4 + 0.6 * uMouse.z);
  fragColor = vec4(color + glow, 1.0);
}
`,
};
