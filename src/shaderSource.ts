// Shader Pad — © 2026 Tiny Moosh Games Inc.
// The editor holds only the user's code. This header is added above it before compiling,
// so every shader gets the same version line, precision and uniforms.

export const HEADER = `#version 300 es
precision highp float;
uniform float uTime;
uniform vec2 uResolution;
uniform vec3 uMouse;
out vec4 fragColor;
`;

/** Number of lines the header adds; compiler line N is user line N - HEADER_LINES. */
export const HEADER_LINES = HEADER.split("\n").length - 1;

/** The full fragment shader source sent to WebGL for the user's code. */
export function buildFragmentSource(userSource: string): string {
  return HEADER + userSource;
}
