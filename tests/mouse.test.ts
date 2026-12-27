import { describe, expect, it } from "vitest";
import { createMouse, pointerFraction } from "../src/mouse";

const rect = { left: 10, top: 20, width: 200, height: 100 };

describe("pointerFraction", () => {
  it("counts x from the left and y from the bottom", () => {
    expect(pointerFraction(60, 45, rect)).toEqual({ x: 0.25, y: 0.75 });
  });

  it("maps the corners", () => {
    expect(pointerFraction(10, 120, rect)).toEqual({ x: 0, y: 0 }); // bottom-left
    expect(pointerFraction(210, 20, rect)).toEqual({ x: 1, y: 1 }); // top-right
  });

  it("clamps positions outside the element (e.g. while dragging past an edge)", () => {
    expect(pointerFraction(-50, 500, rect)).toEqual({ x: 0, y: 0 });
  });
});

describe("createMouse", () => {
  it("sits in the centre, not pressed, until the pointer moves", () => {
    expect(createMouse().uniform(800, 600)).toEqual([400, 300, 0]);
  });

  it("turns the stored fraction into drawing-buffer pixels", () => {
    const m = createMouse();
    m.move({ x: 0.25, y: 0.75 });
    expect(m.uniform(800, 600)).toEqual([200, 450, 0]);
    expect(m.uniform(1600, 1200)).toEqual([400, 900, 0]); // same spot on a 2x screen
  });

  it("sets z to 1 while pressed and back to 0 on release", () => {
    const m = createMouse();
    m.press();
    expect(m.uniform(10, 10)[2]).toBe(1);
    m.release();
    expect(m.uniform(10, 10)[2]).toBe(0);
  });
});
