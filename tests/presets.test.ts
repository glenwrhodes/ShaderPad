import { describe, expect, it } from "vitest";
import { findPreset, PRESETS } from "../src/presets";

// Compiling needs WebGL, so that is checked in the browser (scripts/check-presets.mjs).
// These tests catch mistakes in the list itself.
describe("PRESETS", () => {
  it("has the ten presets in picker order, starting with the gradient", () => {
    expect(PRESETS.map((p) => p.id)).toEqual([
      "gradient",
      "plasma",
      "ripples",
      "sphere",
      "mandelbrot",
      "voronoi",
      "clouds",
      "tunnel",
      "starfield",
      "truchet",
    ]);
  });

  it("has unique ids and non-empty names", () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
    for (const p of PRESETS) expect(p.name.trim()).not.toBe("");
  });

  it("gives each preset a main() that writes fragColor, without the header", () => {
    for (const p of PRESETS) {
      expect(p.source, p.id).toMatch(/void\s+main\s*\(\s*\)/);
      expect(p.source, p.id).toMatch(/fragColor\s*=/);
      expect(p.source, p.id).not.toContain("#version"); // the header adds it; a second one breaks compiling
    }
  });

  it("keeps every line within 60 characters so it fits the pane at 1280px wide", () => {
    const long = PRESETS.flatMap((p) =>
      p.source.split("\n").flatMap((l, i) => (l.length > 60 ? [`${p.id}:${i + 1} (${l.length})`] : [])),
    );
    expect(long).toEqual([]);
  });

  // Measured: the pane shows 36 full lines at 1920x1080; 34 leaves two lines of headroom.
  it("keeps every preset within 34 lines so it reads without scrolling at 1080px tall", () => {
    const long = PRESETS.flatMap((p) => {
      const lines = p.source.split("\n").length;
      return lines > 34 ? [`${p.id} (${lines})`] : [];
    });
    expect(long).toEqual([]);
  });

  it("finds presets by id", () => {
    expect(findPreset("plasma")?.name).toBe("Plasma");
    expect(findPreset("nope")).toBeUndefined();
  });
});
