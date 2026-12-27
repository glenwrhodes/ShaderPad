// Shader Pad — © 2026 Tiny Moosh Games Inc.
// The value fed to uMouse: xy = pointer position in drawing-buffer pixels with y counted from
// the bottom (the same space as gl_FragCoord), z = 1 while the button is held.
// The position is stored as a fraction of the canvas, so it stays right when the window is
// resized and on high-DPI screens; it becomes pixels only when the uniform is read.

export interface Fraction {
  /** 0 at the left edge, 1 at the right. */
  x: number;
  /** 0 at the bottom edge, 1 at the top. */
  y: number;
}

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** Where a pointer event (client coordinates) falls on an element, y flipped to count from the bottom. */
export function pointerFraction(clientX: number, clientY: number, rect: Rect): Fraction {
  return {
    x: clamp01((clientX - rect.left) / rect.width),
    y: clamp01(1 - (clientY - rect.top) / rect.height),
  };
}

export interface Mouse {
  move(at: Fraction): void;
  press(): void;
  release(): void;
  /** uMouse for a drawing buffer of this size. Before the pointer has moved, xy is the centre. */
  uniform(width: number, height: number): [number, number, number];
}

export function createMouse(): Mouse {
  let at: Fraction | null = null;
  let pressed = false;
  return {
    move(next: Fraction): void {
      at = next;
    },
    press(): void {
      pressed = true;
    },
    release(): void {
      pressed = false;
    },
    uniform(width: number, height: number): [number, number, number] {
      const f = at ?? { x: 0.5, y: 0.5 };
      return [f.x * width, f.y * height, pressed ? 1 : 0];
    },
  };
}

/** Feed pointer events on `el` into `mouse`. Pressing starts on the element; releasing counts anywhere. */
export function bindPointer(el: HTMLElement, mouse: Mouse): void {
  const track = (e: PointerEvent): void => mouse.move(pointerFraction(e.clientX, e.clientY, el.getBoundingClientRect()));
  el.addEventListener("pointermove", track);
  el.addEventListener("pointerdown", (e) => {
    track(e);
    mouse.press();
    el.setPointerCapture(e.pointerId); // keep following while dragging off the canvas
  });
  window.addEventListener("pointerup", () => mouse.release());
  window.addEventListener("pointercancel", () => mouse.release());
}
