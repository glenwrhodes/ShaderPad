// Shader Pad — © 2026 Tiny Moosh Games Inc.
// WebGL2 renderer: one full-screen triangle, a swappable fragment program, a frame loop.
// A failed compile leaves the previous working program on screen.

import { createClock } from "./clock";
import { createFpsMeter } from "./fps";
import type { Mouse } from "./mouse";
import { buildFragmentSource } from "./shaderSource";
import type { UniformValues } from "./uniformReadout";

export interface CompileResult {
  /** True if the new shader compiled and linked and is now on screen. */
  ok: boolean;
  /** The compiler/linker log ("" on success). */
  log: string;
  /** Increments on every compile attempt, so callers can wait for a fresh result. */
  id: number;
}

export interface Renderer {
  /** Compile the user's code; on success it replaces the current shader. */
  compile(userSource: string): CompileResult;
  /** Start drawing every frame. */
  start(): void;
  /** The uniform values sent on the most recent frame (a copy). */
  uniforms(): UniformValues;
  /** Freeze uTime at its current value (frames keep drawing, so the mouse still works). */
  pause(): void;
  /** Carry on from the frozen value. */
  resume(): void;
  /** uTime back to 0; stays paused if paused. */
  resetTime(): void;
  readonly paused: boolean;
  /** Frames drawn per second, averaged over the last second. */
  fps(): number;
}

const VERTEX_SRC = `#version 300 es
// One triangle that covers the whole screen; no vertex buffer needed.
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

interface Active {
  program: WebGLProgram;
  uTime: WebGLUniformLocation | null;
  uResolution: WebGLUniformLocation | null;
  uMouse: WebGLUniformLocation | null;
}

export function createRenderer(canvas: HTMLCanvasElement, mouse: Mouse): Renderer {
  const gl = canvas.getContext("webgl2");
  if (!gl) throw new Error("WebGL2 is not available in this browser");

  const vertex = gl.createShader(gl.VERTEX_SHADER)!;
  gl.shaderSource(vertex, VERTEX_SRC);
  gl.compileShader(vertex);
  if (!gl.getShaderParameter(vertex, gl.COMPILE_STATUS)) {
    throw new Error("vertex shader: " + gl.getShaderInfoLog(vertex));
  }
  gl.bindVertexArray(gl.createVertexArray());

  let active: Active | null = null;
  let compileCount = 0;
  const clock = createClock(performance.now());
  const meter = createFpsMeter();
  // Time controls act at the last drawn frame, so a frozen uTime is exactly what is on screen.
  let lastFrame = performance.now();
  let sent: UniformValues = { uTime: 0, uResolution: [canvas.width, canvas.height], uMouse: [0, 0, 0] };

  function compile(userSource: string): CompileResult {
    const id = ++compileCount;
    const fragment = gl!.createShader(gl!.FRAGMENT_SHADER)!;
    gl!.shaderSource(fragment, buildFragmentSource(userSource));
    gl!.compileShader(fragment);
    if (!gl!.getShaderParameter(fragment, gl!.COMPILE_STATUS)) {
      const log = gl!.getShaderInfoLog(fragment) ?? "compile failed";
      gl!.deleteShader(fragment);
      return { ok: false, log, id };
    }

    const program = gl!.createProgram()!;
    gl!.attachShader(program, vertex);
    gl!.attachShader(program, fragment);
    gl!.linkProgram(program);
    gl!.deleteShader(fragment); // stays alive while attached to the program
    if (!gl!.getProgramParameter(program, gl!.LINK_STATUS)) {
      const log = gl!.getProgramInfoLog(program) ?? "link failed";
      gl!.deleteProgram(program);
      return { ok: false, log, id };
    }

    if (active) gl!.deleteProgram(active.program);
    active = {
      program,
      uTime: gl!.getUniformLocation(program, "uTime"),
      uResolution: gl!.getUniformLocation(program, "uResolution"),
      uMouse: gl!.getUniformLocation(program, "uMouse"),
    };
    return { ok: true, log: "", id };
  }

  function frame(now: number): void {
    lastFrame = now;
    meter.tick(now);
    // Match the drawing buffer to the displayed size in device pixels.
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl!.viewport(0, 0, w, h);
    sent = { uTime: clock.seconds(now), uResolution: [w, h], uMouse: mouse.uniform(w, h) };
    if (active) {
      gl!.useProgram(active.program);
      gl!.uniform2f(active.uResolution, ...sent.uResolution);
      gl!.uniform1f(active.uTime, sent.uTime);
      gl!.uniform3f(active.uMouse, ...sent.uMouse);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    }
    requestAnimationFrame(frame);
  }

  return {
    compile,
    start: () => requestAnimationFrame(frame),
    uniforms: () => ({ uTime: sent.uTime, uResolution: [...sent.uResolution], uMouse: [...sent.uMouse] }),
    pause: () => clock.pause(lastFrame),
    resume: () => clock.resume(lastFrame),
    resetTime: () => {
      clock.reset(lastFrame);
      sent = { ...sent, uTime: 0 }; // show 0 straight away, before the next frame
    },
    get paused() {
      return clock.paused;
    },
    fps: () => meter.fps(),
  };
}
