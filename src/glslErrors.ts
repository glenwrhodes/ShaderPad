// Shader Pad — © 2026 Tiny Moosh Games Inc.
// Turns a GLSL compiler log into errors on the user's own line numbers.

export interface GlslError {
  /** 1-based line in the editor, or null if the error isn't on a user line (header, link). */
  line: number | null;
  message: string;
}

export interface ParseOptions {
  /** Lines added above the user's code before compiling. */
  headerLines: number;
  /** Lines in the user's code; errors reported past the end land on the last line. */
  lineCount: number;
}

// ANGLE / Chrome / Firefox / Safari:  "ERROR: 0:17: 'oops' : undeclared identifier"
const ANGLE = /^ERROR:\s*\d+:(\d+):\s*(.*)$/i;
// Mesa (some Linux drivers):            "0:17(9): error: `oops' undeclared"
const MESA = /^\d+:(\d+)(?:\(\d+\))?:\s*error:\s*(.*)$/i;
// Trailing summary lines carry no information of their own.
const SUMMARY = /^ERROR:\s*\d+\s+compilation errors?\.|no code generated/i;
const WARNING = /^WARNING:|:\s*warning:/i;

/** Tidy ANGLE's "'tok' : message" layout; drop the empty token it uses for syntax errors. */
export function cleanMessage(raw: string): string {
  return raw
    .trim()
    .replace(/^''\s*:\s*/, "")
    .replace(/^('[^']*')\s+:\s+/, "$1: ");
}

export function parseCompileLog(log: string, { headerLines, lineCount }: ParseOptions): GlslError[] {
  const errors: GlslError[] = [];
  for (const rawLine of log.split(/\r?\n/)) {
    const text = rawLine.replace(/\0/g, "").trim();
    if (!text || SUMMARY.test(text) || WARNING.test(text)) continue;

    const m = ANGLE.exec(text) ?? MESA.exec(text);
    if (!m) {
      errors.push({ line: null, message: cleanMessage(text.replace(/^ERROR:\s*/i, "")) });
      continue;
    }
    const userLine = Number(m[1]) - headerLines;
    errors.push({
      line: userLine < 1 ? null : Math.min(userLine, Math.max(1, lineCount)),
      message: cleanMessage(m[2]),
    });
  }
  return errors;
}

/** Messages grouped by editor line (errors without a line are left out). */
export function errorsByLine(errors: GlslError[]): Map<number, string[]> {
  const byLine = new Map<number, string[]>();
  for (const e of errors) {
    if (e.line === null) continue;
    const list = byLine.get(e.line) ?? [];
    if (!list.includes(e.message)) list.push(e.message);
    byLine.set(e.line, list);
  }
  return byLine;
}
