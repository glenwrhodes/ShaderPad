import { describe, expect, it } from "vitest";
import { buildFragmentSource, HEADER, HEADER_LINES } from "../src/shaderSource";

describe("buildFragmentSource", () => {
  it("starts with the version line, which GLSL requires to be first", () => {
    expect(buildFragmentSource("void main() {}").startsWith("#version 300 es\n")).toBe(true);
  });

  it("declares the uniforms and output the user code relies on", () => {
    for (const decl of ["uniform float uTime;", "uniform vec2 uResolution;", "uniform vec3 uMouse;", "out vec4 fragColor;"]) {
      expect(HEADER).toContain(decl);
    }
  });

  it("puts user line 1 exactly HEADER_LINES lines down", () => {
    const lines = buildFragmentSource("first\nsecond").split("\n");
    expect(lines[HEADER_LINES]).toBe("first"); // 0-based index == 1-based line HEADER_LINES + 1
    expect(lines[HEADER_LINES + 1]).toBe("second");
  });
});
