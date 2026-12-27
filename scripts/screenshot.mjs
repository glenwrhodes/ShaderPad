// Headless check: open the app, take two screenshots two seconds apart, sample pixels
// on the shader (right of the code pane) and report whether the picture is animating.
// Usage: node scripts/screenshot.mjs [outfile.png]
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openApp } from "./headless.mjs";

const out = process.argv[2] ?? join(tmpdir(), "shaderpad-shot.png");
const outLater = out.replace(/\.png$/i, "") + "-later.png";
const points = { topRight: [1279, 0], bottomRight: [1279, 719], rightMiddle: [1000, 360] };

const app = await openApp();
try {
  await app.page.waitForTimeout(500);
  const first = await app.sample(await app.page.screenshot({ path: out }), points);
  await app.page.waitForTimeout(2000);
  const later = await app.sample(await app.page.screenshot({ path: outLater }), points);
  const animating = JSON.stringify(first) !== JSON.stringify(later);
  console.log(JSON.stringify({ url: app.url, shots: [out, outLater], errors: app.errors, first, later, animating }, null, 2));
  if (app.errors.length) process.exitCode = 1;
} finally {
  await app.close();
}
