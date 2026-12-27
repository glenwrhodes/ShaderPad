// Captures the README screenshot (docs/screenshot.png) headlessly: the mouse-ripples preset
// with the code pane, the mouse held down over the picture so the header shows uMouse.z = 1.
// Usage: npm run capture:readme
import { mkdirSync } from "node:fs";
import { openApp } from "./headless.mjs";

const out = "docs/screenshot.png";
mkdirSync("docs", { recursive: true });

// Real GPU (still headless), so the FPS readout in the picture is a real-hardware number.
const app = await openApp({ width: 1600, height: 900, gpu: true });
try {
  const { page } = app;
  await page.waitForFunction(() => window.shaderPad?.lastCompile);
  const renderer = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "unknown";
  });
  console.log(`renderer: ${renderer}`);
  await page.evaluate(() => window.shaderPad.loadPreset("ripples"));
  await page.mouse.move(1180, 430);
  await page.mouse.down(); // bigger waves, and uMouse shows (x, y, 1) in gold
  // The headless software renderer's frame rate swings with CPU load, so wait (up to 10 s)
  // for a steady reading, then give the readout time to show it. The number is measured.
  await page.waitForTimeout(2000);
  await page.waitForFunction(() => window.shaderPad.fps >= 55, null, { timeout: 10000, polling: 250 }).catch(() => {});
  await page.waitForTimeout(250);
  await page.screenshot({ path: out });
  await page.mouse.up();
  if (app.errors.length) throw new Error("page errors: " + app.errors.join("; "));
  const fps = await page.evaluate(() => Math.round(window.shaderPad.fps));
  console.log(`saved ${out} (${fps} fps)`);
} finally {
  await app.close();
}
