// Shader Pad — © 2026 Tiny Moosh Games Inc.
// Wires the code pane to the renderer and exposes window.shaderPad for scripted capture.

import { createControls } from "./controls";
import { createEditor } from "./editor";
import { errorsByLine, parseCompileLog, type GlslError } from "./glslErrors";
import { createHeaderView } from "./headerView";
import { bindPointer, createMouse } from "./mouse";
import { findPreset, PRESETS } from "./presets";
import { createRenderer, type CompileResult } from "./renderer";
import { HEADER, HEADER_LINES } from "./shaderSource";
import type { UniformValues } from "./uniformReadout";

/** A compile result with the log read into errors on editor lines. */
export interface PadCompileResult extends CompileResult {
  errors: GlslError[];
}

/** Hook for capture scripts and the browser console. */
export interface ShaderPadHook {
  /** The code currently in the editor (without the automatic header). */
  getSource(): string;
  /** Put code in the editor and compile it straight away; returns the result. */
  setSource(source: string): PadCompileResult;
  /** Compile whatever is in the editor now. */
  compile(): PadCompileResult;
  /** Result of the most recent compile attempt (its `id` increments each time). */
  readonly lastCompile: PadCompileResult;
  /** The presets in picker order. */
  readonly presets: { id: string; name: string }[];
  /** The preset chosen in the picker (edits to its code don't change this). */
  readonly presetId: string;
  /** Choose a preset as if picked in the picker: loads its code and compiles it. */
  loadPreset(id: string): PadCompileResult;
  /** The uniform values sent to the shader on the most recent frame. */
  readonly uniforms: UniformValues;
  /** Freeze uTime (same as the Pause button). */
  pause(): void;
  /** Carry on from the frozen uTime (same as Play). */
  resume(): void;
  /** uTime back to 0 (same as Reset); stays paused if paused. */
  resetTime(): void;
  readonly paused: boolean;
  /** Frames per second, averaged over the last second. */
  readonly fps: number;
  /** Hide or show the code pane (same as the H key). */
  setPaneHidden(hidden: boolean): void;
  readonly paneHidden: boolean;
}

declare global {
  interface Window {
    shaderPad: ShaderPadHook;
  }
}

const canvas = document.getElementById("stage") as HTMLCanvasElement;
const textarea = document.getElementById("code") as HTMLTextAreaElement;
const status = document.getElementById("status") as HTMLElement;
const statusText = document.getElementById("status-text") as HTMLElement;
const statusNote = document.getElementById("status-note") as HTMLElement;

// The pane sits above the canvas, so only pointer movement over the picture moves uMouse.
const mouse = createMouse();
bindPointer(canvas, mouse);
const renderer = createRenderer(canvas, mouse);

// The header lines, with each uniform's live value beside it.
createHeaderView(document.getElementById("header-code") as HTMLElement, HEADER, () => renderer.uniforms());
// Pause / Reset / Hide (and the H key), plus the FPS and time readout.
const controls = createControls(renderer);
let lastCompile: PadCompileResult;

/** One-line summary for the status bar: the first error in full, plus how many more. */
function describeErrors(errors: GlslError[]): string {
  if (errors.length === 0) return "Doesn't compile";
  const first = errors[0];
  const where = first.line === null ? "" : `Line ${first.line}: `;
  const more = errors.length > 1 ? `  (+${errors.length - 1} more)` : "";
  return where + first.message + more;
}

function compile(source: string): PadCompileResult {
  const result = renderer.compile(source);
  const errors = result.ok ? [] : parseCompileLog(result.log, { headerLines: HEADER_LINES, lineCount: source.split("\n").length });
  lastCompile = { ...result, errors };

  editor.setErrors(errorsByLine(errors));
  status.className = "pane-status " + (result.ok ? "ok" : "fail");
  statusText.textContent = result.ok ? "Compiled" : describeErrors(errors);
  statusText.title = result.ok ? "" : errors.map((e) => (e.line ? `Line ${e.line}: ` : "") + e.message).join("\n");
  statusNote.textContent = result.ok ? "" : "last working shader still running";
  return lastCompile;
}

const editor = createEditor(
  {
    textarea,
    gutter: document.getElementById("gutter") as HTMLElement,
    backdrop: document.getElementById("backdrop") as HTMLElement,
  },
  compile,
);

// Preset picker: choosing one replaces the editor's code and compiles it.
const picker = document.getElementById("preset") as HTMLSelectElement;
for (const p of PRESETS) picker.add(new Option(p.name, p.id));

function loadPreset(id: string): PadCompileResult {
  const preset = findPreset(id);
  if (!preset) throw new Error(`No preset "${id}". Known: ${PRESETS.map((p) => p.id).join(", ")}`);
  picker.value = preset.id;
  editor.setSource(preset.source);
  textarea.scrollTop = 0;
  textarea.scrollLeft = 0;
  return compile(preset.source);
}

picker.addEventListener("change", () => loadPreset(picker.value));

loadPreset(PRESETS[0].id);
renderer.start();

window.shaderPad = {
  getSource: () => editor.getSource(),
  setSource(source: string): PadCompileResult {
    editor.setSource(source);
    return compile(source);
  },
  compile: () => compile(editor.getSource()),
  get lastCompile() {
    return lastCompile;
  },
  presets: PRESETS.map(({ id, name }) => ({ id, name })),
  get presetId() {
    return picker.value;
  },
  loadPreset,
  get uniforms() {
    return renderer.uniforms();
  },
  pause: () => {
    if (!renderer.paused) controls.togglePause();
  },
  resume: () => {
    if (renderer.paused) controls.togglePause();
  },
  resetTime: () => (document.getElementById("reset") as HTMLButtonElement).click(),
  get paused() {
    return renderer.paused;
  },
  get fps() {
    return renderer.fps();
  },
  setPaneHidden: (hidden: boolean) => controls.setPaneHidden(hidden),
  get paneHidden() {
    return controls.paneHidden;
  },
};
