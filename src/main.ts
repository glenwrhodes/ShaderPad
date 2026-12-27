// Shader Pad — © 2026 Tiny Moosh Games Inc.
// Wires the code pane to the renderer and exposes window.shaderPad for scripted capture.

import { DEFAULT_SHADER } from "./defaultShader";
import { createEditor } from "./editor";
import { createRenderer, type CompileResult } from "./renderer";
import { HEADER } from "./shaderSource";

/** Hook for capture scripts and the browser console. */
export interface ShaderPadHook {
  /** The code currently in the editor (without the automatic header). */
  getSource(): string;
  /** Put code in the editor and compile it straight away; returns the result. */
  setSource(source: string): CompileResult;
  /** Compile whatever is in the editor now. */
  compile(): CompileResult;
  /** Result of the most recent compile attempt (its `id` increments each time). */
  readonly lastCompile: CompileResult;
}

declare global {
  interface Window {
    shaderPad: ShaderPadHook;
  }
}

const canvas = document.getElementById("stage") as HTMLCanvasElement;
const textarea = document.getElementById("code") as HTMLTextAreaElement;
const status = document.getElementById("status") as HTMLElement;
(document.getElementById("header-code") as HTMLElement).textContent = HEADER.trimEnd();

const renderer = createRenderer(canvas);
let lastCompile: CompileResult;

function compile(source: string): CompileResult {
  lastCompile = renderer.compile(source);
  status.className = "pane-status " + (lastCompile.ok ? "ok" : "fail");
  status.textContent = lastCompile.ok ? "Compiled" : "Doesn't compile — still showing the last working shader";
  if (!lastCompile.ok) console.warn("[shader-pad] compile failed\n" + lastCompile.log);
  return lastCompile;
}

const editor = createEditor(textarea, compile);
editor.setSource(DEFAULT_SHADER);
compile(DEFAULT_SHADER);
renderer.start();

window.shaderPad = {
  getSource: () => editor.getSource(),
  setSource(source: string): CompileResult {
    editor.setSource(source);
    return compile(source);
  },
  compile: () => compile(editor.getSource()),
  get lastCompile() {
    return lastCompile;
  },
};
