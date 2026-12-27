// Shader Pad — © 2026 Tiny Moosh Games Inc.
// The shader shown when the page opens: a red/green gradient whose colours drift,
// with a soft glow that follows the mouse.

export const DEFAULT_SHADER = `// Red grows to the right, green grows upwards, slow waves
// drift the colours, and a soft glow follows the mouse.
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec3 base = vec3(uv.x, uv.y, 0.0);

  vec3 speed = vec3(0.30, 0.23, 0.37);
  vec3 phase = vec3(uv.x, uv.y, uv.x + uv.y) * 3.1416;
  vec3 offset = vec3(0.0, 2.1, 4.2);
  vec3 wave = 0.5 + 0.5 * sin(uTime * speed + phase + offset);

  float waveAmount = 0.55;
  vec3 color = mix(base, wave, waveAmount);

  // Glow at the mouse; holding the button brightens it.
  float d = length(gl_FragCoord.xy - uMouse.xy) / uResolution.y;
  float glow = exp(-40.0 * d * d) * (0.4 + 0.6 * uMouse.z);
  fragColor = vec4(color + glow, 1.0);
}
`;
