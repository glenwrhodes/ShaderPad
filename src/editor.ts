// Shader Pad — © 2026 Tiny Moosh Games Inc.
// The code pane: a plain textarea that reports edits once typing pauses.

import { debounce } from "./debounce";

export const RECOMPILE_DELAY_MS = 300;

export interface Editor {
  getSource(): string;
  /** Replace the text without triggering the typing callback. */
  setSource(source: string): void;
}

export function createEditor(textarea: HTMLTextAreaElement, onPause: (source: string) => void): Editor {
  const changed = debounce(() => onPause(textarea.value), RECOMPILE_DELAY_MS);

  textarea.addEventListener("input", () => changed());

  // Tab inserts two spaces instead of leaving the editor.
  textarea.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
    e.preventDefault();
    textarea.setRangeText("  ", textarea.selectionStart, textarea.selectionEnd, "end");
    changed();
  });

  return {
    getSource: () => textarea.value,
    setSource(source: string): void {
      changed.cancel();
      textarea.value = source;
    },
  };
}
