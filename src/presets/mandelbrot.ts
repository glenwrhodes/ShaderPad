// Shader Pad — © 2026 Tiny Moosh Games Inc.
import type { Preset } from "./index";

export const mandelbrot: Preset = {
  id: "mandelbrot",
  name: "Mandelbrot zoom",
  source: `// Mandelbrot set: repeat z = z * z + c for each pixel and
// colour by how fast z escapes. The zoom eases in and out.
void main() {
  vec2 uv = 2.0 * gl_FragCoord.xy - uResolution;
  uv /= uResolution.y;

  float zoom = 1.5 * exp(-4.0 * (1.0 - cos(uTime * 0.2)));
  vec2 target = vec2(-0.743644, 0.131826);
  uv.x -= 0.45; // zoom into a point right of the code pane
  vec2 c = target + uv * zoom;

  vec2 z = vec2(0.0);
  float n = 0.0;
  for (int i = 0; i < 200; i++) {
    z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
    if (dot(z, z) > 64.0) break;
    n += 1.0;
  }

  vec3 color = vec3(0.0); // never escapes: black
  if (n < 200.0) {
    float smoothN = n - log2(log2(dot(z, z))) + 4.0;
    vec3 shift = vec3(0.0, 0.6, 1.0);
    color = 0.5 + 0.5 * cos(0.15 * smoothN + shift + 3.5);
  }
  fragColor = vec4(color, 1.0);
}
`,
};
