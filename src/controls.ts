// Shader Pad — © 2026 Tiny Moosh Games Inc.
// Pane controls: pause/resume and reset for uTime, hiding the pane (button or H key),
// and the FPS/time readout in the status bar.

import type { Renderer } from "./renderer";

export const METER_REFRESH_MS = 200;

export interface Controls {
  togglePause(): void;
  setPaneHidden(hidden: boolean): void;
  readonly paneHidden: boolean;
}

const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

/** True when a key press is meant for typing (editor, inputs, dropdown), not a shortcut. */
function isTypingTarget(t: EventTarget | null): boolean {
  return t instanceof HTMLElement && (t.isContentEditable || ["TEXTAREA", "INPUT", "SELECT"].includes(t.tagName));
}

export function createControls(renderer: Renderer): Controls {
  const pane = byId<HTMLElement>("pane");
  const pauseBtn = byId<HTMLButtonElement>("pause");
  const meter = byId<HTMLElement>("meter");

  function showPaused(): void {
    pauseBtn.textContent = renderer.paused ? "Play" : "Pause";
    pauseBtn.classList.toggle("on", renderer.paused);
    pauseBtn.setAttribute("aria-pressed", String(renderer.paused));
  }

  function togglePause(): void {
    if (renderer.paused) renderer.resume();
    else renderer.pause();
    showPaused();
    refreshMeter();
  }

  function setPaneHidden(hidden: boolean): void {
    document.body.classList.toggle("pane-hidden", hidden);
    pane.setAttribute("aria-hidden", String(hidden));
    // Don't leave the caret in a hidden editor, or key presses would type into it.
    if (hidden && document.activeElement instanceof HTMLElement && pane.contains(document.activeElement)) {
      document.activeElement.blur();
    }
  }

  function refreshMeter(): void {
    const t = renderer.uniforms().uTime.toFixed(2);
    meter.textContent = renderer.paused ? `paused · ${t} s` : `${Math.round(renderer.fps())} fps · ${t} s`;
    meter.classList.toggle("paused", renderer.paused);
  }

  pauseBtn.addEventListener("click", togglePause);
  byId("reset").addEventListener("click", () => {
    renderer.resetTime();
    refreshMeter();
  });
  byId("hide").addEventListener("click", () => setPaneHidden(true));
  byId("show-pane").addEventListener("click", () => setPaneHidden(false));

  window.addEventListener("keydown", (e) => {
    // Esc leaves the editor, so H can be used next.
    if (e.key === "Escape" && isTypingTarget(e.target)) {
      (e.target as HTMLElement).blur();
      return;
    }
    if ((e.key === "h" || e.key === "H") && !e.ctrlKey && !e.altKey && !e.metaKey && !isTypingTarget(e.target)) {
      e.preventDefault();
      setPaneHidden(!document.body.classList.contains("pane-hidden"));
    }
  });

  showPaused();
  refreshMeter();
  setInterval(refreshMeter, METER_REFRESH_MS);

  return {
    togglePause,
    setPaneHidden,
    get paneHidden() {
      return document.body.classList.contains("pane-hidden");
    },
  };
}
