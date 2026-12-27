// Shader Pad — © 2026 Tiny Moosh Games Inc.
// The code pane: a plain textarea that reports edits once typing pauses, with a line-number
// gutter and a backdrop layer behind the (transparent) textarea that marks error lines and
// shows their messages just after the code.

import { debounce } from "./debounce";

export const RECOMPILE_DELAY_MS = 300;

export interface EditorElements {
  textarea: HTMLTextAreaElement;
  /** Holds one number per line; moved vertically to follow scrolling. */
  gutter: HTMLElement;
  /** Holds one row per line behind the textarea; moved to follow scrolling. */
  backdrop: HTMLElement;
}

export interface Editor {
  getSource(): string;
  /** Replace the text without triggering the typing callback. */
  setSource(source: string): void;
  /** Mark these lines (1-based) with their messages; an empty map clears all marks. */
  setErrors(byLine: Map<number, string[]>): void;
}

export function createEditor({ textarea, gutter, backdrop }: EditorElements, onPause: (source: string) => void): Editor {
  const changed = debounce(() => onPause(textarea.value), RECOMPILE_DELAY_MS);
  let errors = new Map<number, string[]>();

  function render(): void {
    const lines = textarea.value.split("\n");
    const numbers = document.createDocumentFragment();
    const rows = document.createDocumentFragment();
    lines.forEach((text, i) => {
      const n = i + 1;
      const messages = errors.get(n);

      const num = document.createElement("div");
      num.className = messages ? "num err" : "num";
      num.textContent = String(n);
      numbers.append(num);

      const row = document.createElement("div");
      row.className = messages ? "row err" : "row";
      if (messages) {
        // Invisible copy of the code so the message starts right after it.
        const ghost = document.createElement("span");
        ghost.className = "ghost";
        ghost.textContent = text;
        const msg = document.createElement("span");
        msg.className = "msg";
        msg.textContent = messages.join("  ·  ");
        row.append(ghost, msg);
      }
      rows.append(row);
    });
    gutter.replaceChildren(numbers);
    backdrop.replaceChildren(rows);
    syncScroll();
  }

  function syncScroll(): void {
    gutter.style.transform = `translateY(${-textarea.scrollTop}px)`;
    backdrop.style.transform = `translate(${-textarea.scrollLeft}px, ${-textarea.scrollTop}px)`;
  }

  textarea.addEventListener("input", () => {
    render(); // line numbers follow the text at once; marks update after the recompile
    changed();
  });
  textarea.addEventListener("scroll", syncScroll);

  // Tab inserts two spaces instead of leaving the editor.
  textarea.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
    e.preventDefault();
    textarea.setRangeText("  ", textarea.selectionStart, textarea.selectionEnd, "end");
    render();
    changed();
  });

  return {
    getSource: () => textarea.value,
    setSource(source: string): void {
      changed.cancel();
      textarea.value = source;
      render();
    },
    setErrors(byLine: Map<number, string[]>): void {
      errors = byLine;
      render();
    },
  };
}
