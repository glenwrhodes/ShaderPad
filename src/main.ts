// Shader Pad — © 2026 Tiny Moosh Games Inc.
// Step 1: a full-window fragment shader redrawn every frame, animated by uTime.

import { createClock } from "./clock";

const VERTEX_SRC = `#version 300 es
// One triangle that covers the whole screen; no vertex buffer needed.
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT_SRC = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uTime;
out vec4 fragColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;  // 0..1, origin bottom-left
  vec3 base = vec3(uv.x, uv.y, 0.0);        // red rightwards, green upwards
  // Each channel drifts on its own slow sine wave, offset across the screen,
  // so the gradient keeps its shape while its colours cycle.
  vec3 wave = 0.5 + 0.5 * sin(uTime * vec3(0.30, 0.23, 0.37) + vec3(uv.x, uv.y, uv.x + uv.y) * 3.1416 + vec3(0.0, 2.1, 4.2));
  fragColor = vec4(mix(base, wave, 0.55), 1.0);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? "shader compile failed");
  }
  return shader;
}

function link(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? "program link failed");
  }
  return program;
}

const canvas = document.getElementById("stage") as HTMLCanvasElement;
const gl = canvas.getContext("webgl2");
if (!gl) throw new Error("WebGL2 is not available in this browser");

const program = link(gl, VERTEX_SRC, FRAGMENT_SRC);
const uResolution = gl.getUniformLocation(program, "uResolution");
const uTime = gl.getUniformLocation(program, "uTime");
gl.bindVertexArray(gl.createVertexArray());

const clock = createClock(performance.now());

function frame(now: number): void {
  // Match the drawing buffer to the displayed size in device pixels.
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  gl!.viewport(0, 0, w, h);
  gl!.useProgram(program);
  gl!.uniform2f(uResolution, w, h);
  gl!.uniform1f(uTime, clock.seconds(now));
  gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  requestAnimationFrame(frame);
}

// Size is checked every frame, so window resizes need no separate listener.
requestAnimationFrame(frame);
