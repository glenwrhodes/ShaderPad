import { describe, expect, it } from "vitest";
import { HEADER } from "../src/shaderSource";
import { declarationWidth, formatUniform, headerRows, type UniformValues } from "../src/uniformReadout";

const values: UniformValues = { uTime: 12.3456, uResolution: [1920, 1080], uMouse: [811.6, 340.2, 1] };

describe("headerRows", () => {
  it("gives one row per header line and marks the three uniforms", () => {
    const rows = headerRows(HEADER);
    expect(rows.map((r) => r.text)).toEqual(HEADER.trimEnd().split("\n"));
    expect(rows.flatMap((r) => (r.uniform ? [r.uniform] : []))).toEqual(["uTime", "uResolution", "uMouse"]);
  });

  it("leaves non-uniform lines and unknown uniforms unmarked", () => {
    const rows = headerRows("#version 300 es\nuniform float uOther;\nout vec4 fragColor;\n");
    expect(rows.map((r) => r.uniform)).toEqual([null, null, null]);
  });
});

describe("formatUniform", () => {
  it("shows time to two decimals", () => {
    expect(formatUniform("uTime", values)).toBe("12.35");
  });

  it("shows resolution and mouse as whole pixels, with the mouse button as 0 or 1", () => {
    expect(formatUniform("uResolution", values)).toBe("(1920, 1080)");
    expect(formatUniform("uMouse", values)).toBe("(812, 340, 1)");
  });
});

describe("declarationWidth", () => {
  it("is the longest uniform line, so values line up", () => {
    expect(declarationWidth(headerRows(HEADER))).toBe("uniform vec2 uResolution;".length);
  });
});
