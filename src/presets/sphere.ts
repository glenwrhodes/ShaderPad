// Shader Pad — © 2026 Tiny Moosh Games Inc.
import type { Preset } from "./index";

export const sphere: Preset = {
  id: "sphere",
  name: "Ray-marched sphere",
  source: `// Ray marching: step along each ray by map(), the distance
// to the surface, until it hits. The mouse moves the light.
float map(vec3 p) {
  float bumps = sin(6.0 * p.x + uTime) * sin(6.0 * p.y);
  return length(p) - 1.0 + 0.05 * bumps;
}

void main() {
  vec2 uv = 2.0 * gl_FragCoord.xy - uResolution;
  uv /= uResolution.y;
  vec3 eye = vec3(-0.9, 0.0, 3.0); // clear of the pane
  vec3 ray = normalize(vec3(uv, -1.5));

  float t = 0.0, d = 1.0;
  for (int i = 0; i < 80 && d > 0.001 && t < 6.0; i++) {
    d = map(eye + ray * t);
    t += d * 0.8; // small steps: the bumps bend distances
  }
  vec3 color = vec3(0.04, 0.05, 0.09) * (1.5 - length(uv));
  if (t < 6.0) {
    vec3 p = eye + ray * t;
    vec2 e = vec2(0.001, 0.0);
    vec3 n = normalize(vec3(map(p + e.xyy), map(p + e.yxy),
                            map(p + e.yyx)) - map(p));
    vec2 m = 4.0 * uMouse.xy / uResolution - 2.0;
    vec3 light = normalize(vec3(m, 1.2));
    float diffuse = max(dot(n, light), 0.0);
    vec3 bounce = reflect(-light, n);
    float shine = pow(max(dot(bounce, -ray), 0.0), 32.0);
    color = vec3(0.9, 0.45, 0.2) * (0.1 + diffuse) + shine;
  }
  fragColor = vec4(color, 1.0);
}
`,
};
