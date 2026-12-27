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

  it("freezes while paused", () => {
    const c = createClock(0);
    c.pause(2000);
    expect(c.paused).toBe(true);
    expect(c.seconds(2000)).toBe(2);
    expect(c.seconds(9000)).toBe(2);
  });

  it("resumes from the frozen value without a jump", () => {
    const c = createClock(0);
    c.pause(2000);
    c.resume(5000); // 3 s spent paused are skipped
    expect(c.paused).toBe(false);
    expect(c.seconds(5000)).toBe(2);
    expect(c.seconds(6000)).toBe(3);
  });

  it("ignores a second pause or a resume while running", () => {
    const c = createClock(0);
    c.resume(1000);
    expect(c.seconds(1000)).toBe(1);
    c.pause(2000);
    c.pause(4000);
    expect(c.seconds(9000)).toBe(2);
  });

  it("resets to zero and keeps running", () => {
    const c = createClock(0);
    c.reset(5000);
    expect(c.seconds(5000)).toBe(0);
    expect(c.seconds(6500)).toBe(1.5);
  });

  it("resets to zero and stays paused if it was paused", () => {
    const c = createClock(0);
    c.pause(3000);
    c.reset(4000);
    expect(c.paused).toBe(true);
    expect(c.seconds(8000)).toBe(0);
    c.resume(9000);
    expect(c.seconds(10000)).toBe(1);
  });
});
