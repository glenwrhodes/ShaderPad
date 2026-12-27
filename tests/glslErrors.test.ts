import { describe, expect, it } from "vitest";
import { cleanMessage, errorsByLine, parseCompileLog } from "../src/glslErrors";

const opts = { headerLines: 5, lineCount: 14 };

describe("parseCompileLog", () => {
  it("maps an ANGLE error back to the editor line", () => {
    expect(parseCompileLog("ERROR: 0:17: 'oops' : undeclared identifier\n", opts)).toEqual([
      { line: 12, message: "'oops': undeclared identifier" },
    ]);
  });

  it("reads several errors and skips the summary line", () => {
    const log = [
      "ERROR: 0:8: 'x' : undeclared identifier",
      "ERROR: 0:9: '' : syntax error",
      "ERROR: 2 compilation errors.  No code generated.",
      "",
    ].join("\n");
    expect(parseCompileLog(log, opts)).toEqual([
      { line: 3, message: "'x': undeclared identifier" },
      { line: 4, message: "syntax error" },
    ]);
  });

  it("reads the Mesa format too", () => {
    expect(parseCompileLog("0:10(5): error: `y' undeclared", opts)).toEqual([{ line: 5, message: "`y' undeclared" }]);
  });

  it("gives errors inside the header no line", () => {
    expect(parseCompileLog("ERROR: 0:3: 'uTime' : redefinition", opts)[0].line).toBeNull();
  });

  it("puts errors reported past the end on the last line (e.g. a missing brace)", () => {
    expect(parseCompileLog("ERROR: 0:40: '' : syntax error", opts)[0].line).toBe(14);
  });

  it("keeps unrecognised text as an error with no line", () => {
    expect(parseCompileLog("Missing main()", opts)).toEqual([{ line: null, message: "Missing main()" }]);
  });

  it("ignores warnings and empty logs", () => {
    expect(parseCompileLog("WARNING: 0:9: 'x' : unused\n", opts)).toEqual([]);
    expect(parseCompileLog("", opts)).toEqual([]);
  });
});

describe("cleanMessage", () => {
  it("tightens ANGLE's spacing around the token", () => {
    expect(cleanMessage(" '=' :  cannot convert from 'const int' to 'highp float' ")).toBe(
      "'=': cannot convert from 'const int' to 'highp float'",
    );
  });
});

describe("errorsByLine", () => {
  it("groups messages by line, drops duplicates and line-less errors", () => {
    const map = errorsByLine([
      { line: 3, message: "a" },
      { line: 3, message: "b" },
      { line: 3, message: "a" },
      { line: null, message: "c" },
      { line: 7, message: "d" },
    ]);
    expect([...map.entries()]).toEqual([
      [3, ["a", "b"]],
      [7, ["d"]],
    ]);
  });
});
