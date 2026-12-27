// Headless check: start Vite, load the page in headless Chromium, save a screenshot,
// sample a few pixels, then shut everything down. Nothing is shown on screen.
// Usage: node scripts/screenshot.mjs [outfile.png]
import { createServer } from "vite";
import { chromium } from "playwright";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { existsSync, readdirSync } from "node:fs";

// Use Playwright's own browser if present; otherwise reuse any cached headless shell,
// otherwise fall back to the installed Edge (headless). Never downloads anything.
function launchOptions() {
  const base = { headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] };
  if (existsSync(chromium.executablePath())) return base;
  const cache = join(process.env.LOCALAPPDATA ?? "", "ms-playwright");
  const shells = existsSync(cache) ? readdirSync(cache).filter((d) => d.startsWith("chromium_headless_shell-")).sort().reverse() : [];
  for (const d of shells) {
    const exe = join(cache, d, "chrome-headless-shell-win64", "chrome-headless-shell.exe");
    if (existsSync(exe)) return { ...base, executablePath: exe };
  }
  return { ...base, channel: "msedge" };
}

const out = process.argv[2] ?? join(tmpdir(), "shaderpad-shot.png");
const server = await createServer({ server: { port: 5199, strictPort: false }, logLevel: "error" });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch(launchOptions());
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(url);
  // Sample pixels from the screenshot itself (what the user actually sees).
  // A WebGL canvas can't be read back after it is presented, so don't read the canvas.
  const sample = (png) => page.evaluate(async (dataUrl) => {
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    const off = document.createElement("canvas");
    off.width = img.width; off.height = img.height;
    const ctx = off.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const at = (x, y) => Array.from(ctx.getImageData(x, y, 1, 1).data.slice(0, 3));
    const W = img.width - 1, H = img.height - 1;
    return { size: [img.width, img.height], topLeft: at(0, 0), topRight: at(W, 0), bottomLeft: at(0, H), bottomRight: at(W, H), centre: at(W >> 1, H >> 1) };
  }, "data:image/png;base64," + png.toString("base64"));

  // Two shots two seconds apart: the second shows whether the picture is animating.
  const outLater = out.replace(/\.png$/i, "") + "-later.png";
  await page.waitForTimeout(500);
  const first = await sample(await page.screenshot({ path: out }));
  await page.waitForTimeout(2000);
  const later = await sample(await page.screenshot({ path: outLater }));
  const animating = JSON.stringify(first.centre) !== JSON.stringify(later.centre);
  console.log(JSON.stringify({ url, shots: [out, outLater], errors, first, later, animating }, null, 2));
  if (errors.length) process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
}
