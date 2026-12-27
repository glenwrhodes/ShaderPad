// Shared helper for headless checks: starts Vite and a headless Chromium, opens the app.
// Nothing is shown on screen and nothing is downloaded.
import { createServer } from "vite";
import { chromium } from "playwright";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

// Use Playwright's own browser if present; otherwise reuse any cached headless shell,
// otherwise fall back to the installed Edge (headless).
// Checks render in software (SwiftShader) so results don't depend on the machine's GPU;
// `gpu: true` renders on the real GPU through ANGLE (still headless), for screenshots.
function launchOptions({ gpu = false } = {}) {
  const args = gpu ? ["--use-angle=default", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
  const base = { headless: true, args };
  if (existsSync(chromium.executablePath())) return base;
  const cache = join(process.env.LOCALAPPDATA ?? "", "ms-playwright");
  const shells = existsSync(cache) ? readdirSync(cache).filter((d) => d.startsWith("chromium_headless_shell-")).sort().reverse() : [];
  for (const d of shells) {
    const exe = join(cache, d, "chrome-headless-shell-win64", "chrome-headless-shell.exe");
    if (existsSync(exe)) return { ...base, executablePath: exe };
  }
  return { ...base, channel: "msedge" };
}

/**
 * Starts the app and returns { page, url, errors, sample, close }.
 * `scale` = devicePixelRatio; `gpu` = render on the real GPU instead of in software.
 */
export async function openApp({ width = 1280, height = 720, scale = 1, gpu = false } = {}) {
  const server = await createServer({ server: { port: 5199, strictPort: false }, logLevel: "error" });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  const browser = await chromium.launch(launchOptions({ gpu }));
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(url);

  // Read pixels from a screenshot (what the user actually sees). A WebGL canvas
  // can't be read back after it is presented, so never read the canvas itself.
  // `points` is { name: [x, y] } in CSS pixels; returns { name: [r, g, b] }.
  const sample = (png, points) =>
    page.evaluate(
      async ({ dataUrl, points, scale }) => {
        const img = new Image();
        img.src = dataUrl;
        await img.decode();
        const off = document.createElement("canvas");
        off.width = img.width;
        off.height = img.height;
        const ctx = off.getContext("2d");
        ctx.drawImage(img, 0, 0);
        const out = {};
        for (const [name, [x, y]] of Object.entries(points)) {
          const px = Math.min(img.width - 1, Math.round(x * scale));
          const py = Math.min(img.height - 1, Math.round(y * scale));
          out[name] = Array.from(ctx.getImageData(px, py, 1, 1).data.slice(0, 3));
        }
        return out;
      },
      { dataUrl: "data:image/png;base64," + png.toString("base64"), points, scale },
    );

  const close = async () => {
    await browser.close();
    await server.close();
  };
  return { page, url, errors, sample, close };
}
