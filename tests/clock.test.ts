import { describe, expect, it } from "vitest";
import { createClock } from "../src/clock";

describe("createClock", () => {
  it("starts at zero", () => {
    expect(createClock(1000).seconds(1000)).toBe(0);
  });

  it("converts elapsed milliseconds to seconds", () => {
    expect(createClock(1000).seconds(3500)).toBeCloseTo(2.5);
  });

  it("never goes negative (rAF timestamps can predate the start)", () => {
    expect(createClock(1000).seconds(990)).toBe(0);
  });
});
