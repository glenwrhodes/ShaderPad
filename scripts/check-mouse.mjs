// Headless check of uMouse with the default shader, using a real (simulated) mouse:
// the glow starts in the centre, follows the pointer over the picture, ignores movement over
// the code pane, gets brighter while the button is held, and follows a drag.
// Runs at devicePixelRatio 1 and 2.  Usage: node scripts/check-mouse.mjs [outdir]
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openApp } from "./headless.mjs";

const dir = process.argv[2] ?? tmpdir();
// With waveAmount 0.0 the background has no blue, so blue = glow * 255:
// 0.4 * 255 = 102 at the pointer, 255 (clamped) while pressed, ~0 far from it.
const IDLE = 102;
const A = [1000, 220]; // upper right of the picture
const B = [820, 560]; // lower middle, far enough from A that A's glow is ~0 there
const C = [640, 360]; // canvas centre: where the glow sits before the mouse moves
// C is only ~10px right of the pane, whose drop shadow darkens it, so the start position is
// checked at two points mirrored above and below C, 40px right and 40px up/down:
// 102 * exp(-40 * (40² + 40²) / 720²) ≈ 80 at both if the glow is centred on C.
const C_UP = [680, 320];
const C_DOWN = [680, 400];
const START_RING = Math.round(IDLE * Math.exp((-40 * (40 * 40 + 40 * 40)) / (720 * 720)));
const OVER_PANE = [300, 300];

const checks = [];
const check = (name, pass, detail) => checks.push({ name, pass: Boolean(pass), ...(detail !== undefined && { detail }) });
const blueNear = (v, target, tol = 4) => Math.abs(v - target) <= tol;

for (const scale of [1, 2]) {
  const app = await openApp({ scale });
  const { page } = app;
  const tag = `@${scale}x`;
  const blue = async (name) => {
    await page.waitForTimeout(120); // a few frames
    const s = await app.sample(await page.screenshot(name ? { path: join(dir, `shaderpad-mouse-${name}${scale}x.png`) } : {}), { A, B, C, C_UP, C_DOWN });
    return { A: s.A[2], B: s.B[2], C: s.C[2], C_UP: s.C_UP[2], C_DOWN: s.C_DOWN[2] };
  };
  try {
    await page.waitForFunction(() => window.shaderPad?.lastCompile);
    const r = await page.evaluate(() => window.shaderPad.setSource(window.shaderPad.getSource().replace("waveAmount = 0.55", "waveAmount = 0.0")));
    check(`${tag} default shader (waveAmount 0.0) compiles`, r.ok, r.log || undefined);

    const start = await blue("start");
    check(`${tag} glow starts in the centre`, blueNear(start.C_UP, START_RING) && blueNear(start.C_DOWN, START_RING) && start.A < 6 && start.B < 6, { ...start, expectedRing: START_RING });

    await page.mouse.move(...A);
    const atA = await blue("follow");
    check(`${tag} glow moves to the pointer (y counted from the bottom)`, blueNear(atA.A, IDLE) && atA.B < 6 && atA.C < 30, atA);

    await page.mouse.move(...B);
    const atB = await blue();
    check(`${tag} glow follows the pointer`, blueNear(atB.B, IDLE) && atB.A < 6, atB);

    await page.mouse.move(...OVER_PANE);
    const overPane = await blue();
    check(`${tag} moving over the code pane leaves the glow where it was`, blueNear(overPane.B, IDLE), overPane);

    await page.mouse.move(...B);
    await page.mouse.down();
    const pressed = await blue("pressed");
    check(`${tag} holding the button brightens the glow`, pressed.B >= 250, pressed);

    await page.mouse.move(...A, { steps: 8 });
    const dragged = await blue();
    check(`${tag} dragging carries the bright glow along`, dragged.A >= 250 && dragged.B < 6, dragged);

    await page.mouse.up();
    const released = await blue();
    check(`${tag} releasing returns it to normal`, blueNear(released.A, IDLE), released);

    check(`${tag} no page errors`, app.errors.length === 0, app.errors.length ? app.errors : undefined);
  } finally {
    await app.close();
  }
}

for (const c of checks) console.log(`${c.pass ? "PASS" : "FAIL"}  ${c.name}${c.detail !== undefined ? "  " + JSON.stringify(c.detail) : ""}`);
console.log(`screenshots: ${join(dir, "shaderpad-mouse-*.png")}`);
if (checks.some((c) => !c.pass)) process.exitCode = 1;
