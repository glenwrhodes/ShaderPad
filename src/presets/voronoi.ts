// Shader Pad — © 2026 Tiny Moosh Games Inc.
import type { Preset } from "./index";

export const voronoi: Preset = {
  id: "voronoi",
  name: "Voronoi cells",
  source: `// Voronoi cells: each grid square holds one drifting point,
// and every pixel takes the colour of the nearest point.
vec2 random2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)),
           dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}

void main() {
  vec2 p = 6.0 * gl_FragCoord.xy / uResolution.y;
  vec2 cell = floor(p);

  float best = 9.0; // distance to the nearest point
  float next = 9.0; // distance to the second nearest
  vec2 id = vec2(0.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 c = cell + vec2(x, y);
      vec2 wobble = sin(uTime * 0.8 + 6.2832 * random2(c));
      float d = length(p - (c + 0.5 + 0.4 * wobble));
      if (d < best) { next = best; best = d; id = c; }
      else if (d < next) { next = d; }
    }
  }

  float hue = random2(id).x;
  vec3 color = 0.6 + 0.4 * cos(6.28 * hue + vec3(0, 2, 4));
  color *= 1.0 - 0.5 * best; // darker away from the point
  color *= smoothstep(0.0, 0.08, next - best); // edges
  fragColor = vec4(color, 1.0);
}
`,
};
