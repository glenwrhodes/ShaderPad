// Shader Pad — © 2026 Tiny Moosh Games Inc.
import type { Preset } from "./index";

export const clouds: Preset = {
  id: "clouds",
  name: "Noise clouds",
  source: `// Clouds: fractal noise. Layers of smooth random noise,
// each finer and fainter, drift across a blue sky.
float random(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f); // smooth blend
  float a = random(i), b = random(i + vec2(1, 0));
  float c = random(i + vec2(0, 1));
  float d = random(i + vec2(1, 1));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

void main() {
  vec2 p = 3.0 * gl_FragCoord.xy / uResolution.y;
  p.x += uTime * 0.15; // wind

  float n = 0.0, amp = 0.5;
  for (int i = 0; i < 6; i++) {
    n += amp * noise(p + uTime * 0.05 * float(i));
    p = mat2(1.6, 1.2, -1.2, 1.6) * p; // finer, turned
    amp *= 0.5;
  }
  float y = gl_FragCoord.y / uResolution.y;
  vec3 low = vec3(0.45, 0.7, 1.0);
  vec3 sky = mix(low, vec3(0.1, 0.3, 0.75), y);
  vec3 cloud = mix(vec3(0.7, 0.75, 0.85), vec3(1.0), n);
  float cover = smoothstep(0.4, 0.75, n);
  fragColor = vec4(mix(sky, cloud, cover), 1.0);
}
`,
};
