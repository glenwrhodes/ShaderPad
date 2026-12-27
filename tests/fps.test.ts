import { describe, expect, it } from "vitest";
import { createFpsMeter } from "../src/fps";

describe("createFpsMeter", () => {
  it("reads 0 until it has two frames", () => {
    const m = createFpsMeter();
    expect(m.fps()).toBe(0);
    m.tick(0);
    expect(m.fps()).toBe(0);
  });

  it("measures a steady 60 fps", () => {
    const m = createFpsMeter();
    for (let i = 0; i <= 120; i++) m.tick(i * (1000 / 60));
    expect(m.fps()).toBeCloseTo(60, 5);
  });

  it("only counts the last second, so it follows a slowdown", () => {
    const m = createFpsMeter();
    let t = 0;
    for (let i = 0; i < 120; i++) m.tick((t += 1000 / 60)); // two seconds at 60
    for (let i = 0; i < 40; i++) m.tick((t += 1000 / 20)); // two seconds at 20
    expect(m.fps()).toBeCloseTo(20, 5);
  });
});
