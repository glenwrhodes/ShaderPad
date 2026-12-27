// Headless check of the live uniform readout in the pane header, with a simulated mouse:
// uTime counts up and refreshes a few times a second, uResolution matches the drawing buffer
// (also after a resize), uMouse follows the pointer over the picture with y from the bottom,
// z goes to 1 while the button is held. Runs at devicePixelRatio 1 and 2.
// Usage: node scripts/check-uniforms.mjs [outdir]
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openApp } from "./headless.mjs";

const dir = process.argv[2] ?? tmpdir();
const checks = [];
const check = (name, pass, detail) => checks.push({ name, pass: Boolean(pass), ...(detail !== undefined && { detail }) });
const SETTLE = 350; // > one 200 ms refresh plus a frame

for (const scale of [1, 2]) {
  const app = await openApp({ scale });
  const { page } = app;
  const tag = `@${scale}x`;
  /** The three values as the header shows them. */
  const shown = () =>
    page.evaluate(() => {
      const get = (n) => document.querySelector(`.uval[data-uniform="${n}"]`);
      return {
        uTime: get("uTime").textContent,
        uResolution: get("uResolution").textContent,
        uMouse: get("uMouse").textContent,
        pressed: get("uMouse").classList.contains("pressed"),
      };
    });
  try {
    await page.waitForFunction(() => window.shaderPad?.lastCompile);
    await page.waitForTimeout(SETTLE);
    const first = await shown();
    check(`${tag} uResolution shows the drawing buffer size`, first.uResolution === `(${1280 * scale}, ${720 * scale})`, first.uResolution);
    check(`${tag} uMouse starts in the centre, not pressed`, first.uMouse === `(${640 * scale}, ${360 * scale}, 0)` && !first.pressed, first.uMouse);

    // uTime: counts up in real time (compared with the page's own clock, since each read is a
    // round trip of unknown length), and the text refreshes a few times a second.
    const clockNow = () => page.evaluate(() => performance.now() / 1000);
    const t0 = Number((await shown()).uTime);
    const c0 = await clockNow();
    const seen = new Set();
    for (let i = 0; i < 20; i++) {
      seen.add((await shown()).uTime);
      await page.waitForTimeout(50);
    }
    const t1 = Number((await shown()).uTime);
    const c1 = await clockNow();
    const drift = Math.abs(t1 - t0 - (c1 - c0));
    check(`${tag} uTime counts up in real seconds`, t1 > t0 && drift < 0.3, { uTimeRose: +(t1 - t0).toFixed(2), clockRose: +(c1 - c0).toFixed(2) });
    check(`${tag} values refresh a few times a second`, seen.size / (c1 - c0) >= 3, { distinct: seen.size, seconds: +(c1 - c0).toFixed(2) });

    // uMouse follows the pointer over the picture, y counted from the bottom.
    await page.mouse.move(1000, 220);
    await page.waitForTimeout(SETTLE);
    const moved = await shown();
    check(`${tag} uMouse follows the pointer (y from the bottom)`, moved.uMouse === `(${1000 * scale}, ${500 * scale}, 0)`, moved.uMouse);

    await page.mouse.move(300, 300); // over the code pane
    await page.waitForTimeout(SETTLE);
    check(`${tag} moving over the pane leaves uMouse alone`, (await shown()).uMouse === moved.uMouse);

    await page.mouse.move(1000, 220);
    await page.mouse.down();
    await page.waitForTimeout(SETTLE);
    const held = await shown();
    check(`${tag} z goes to 1 while the button is held (and turns gold)`, held.uMouse === `(${1000 * scale}, ${500 * scale}, 1)` && held.pressed, held);
    if (scale === 1) await page.screenshot({ path: join(dir, "shaderpad-uniforms-pressed.png") });

    await page.mouse.up();
    await page.waitForTimeout(SETTLE);
    const released = await shown();
    check(`${tag} z goes back to 0 on release`, released.uMouse.endsWith(", 0)") && !released.pressed, released.uMouse);

    // The header agrees with what the renderer sent (the hook reads the same values).
    const agree = await page.evaluate(() => {
      const u = window.shaderPad.uniforms;
      const res = document.querySelector('.uval[data-uniform="uResolution"]').textContent;
      return res === `(${u.uResolution.join(", ")})`;
    });
    check(`${tag} header matches window.shaderPad.uniforms`, agree);

    // Resize the window: uResolution follows.
    await page.setViewportSize({ width: 1000, height: 600 });
    await page.waitForTimeout(SETTLE);
    const resized = await shown();
    check(`${tag} uResolution follows a window resize`, resized.uResolution === `(${1000 * scale}, ${600 * scale})`, resized.uResolution);

    check(`${tag} no page errors`, app.errors.length === 0, app.errors.length ? app.errors : undefined);
  } finally {
    await app.close();
  }
}

for (const c of checks) console.log(`${c.pass ? "PASS" : "FAIL"}  ${c.name}${c.detail !== undefined ? "  " + JSON.stringify(c.detail) : ""}`);
console.log(`screenshot: ${join(dir, "shaderpad-uniforms-pressed.png")}`);
if (checks.some((c) => !c.pass)) process.exitCode = 1;
