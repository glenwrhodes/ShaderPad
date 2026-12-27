// Headless check of the preset picker, using the real <select>:
// each preset loads its code into the editor, compiles without errors, animates, and looks
// different from the others; edits are dropped when switching back; ripples centre on the mouse.
// Usage: node scripts/check-presets.mjs [outdir]
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openApp } from "./headless.mjs";

const dir = process.argv[2] ?? tmpdir();
// A grid of 48 points on the picture, right of the code pane. A grid (rather than a few
// hand-picked points) also catches motion in sparse presets like the starfield.
const PROBES = {};
for (let gx = 0; gx < 8; gx++) for (let gy = 0; gy < 6; gy++) PROBES[`g${gx}_${gy}`] = [680 + gx * 80, 50 + gy * 120];

const checks = [];
const check = (name, pass, detail) => checks.push({ name, pass: Boolean(pass), ...(detail !== undefined && { detail }) });
const differs = (a, b, min = 12) => Object.keys(a).some((k) => a[k].some((v, i) => Math.abs(v - b[k][i]) >= min));

const app = await openApp();
const { page } = app;
try {
  await page.waitForFunction(() => window.shaderPad?.lastCompile);
  // The expected presets, straight from the app's own module (served by Vite).
  const presets = await page.evaluate(async () => (await import("/src/presets/index.ts")).PRESETS.map((p) => ({ ...p })));
  const options = await page.$$eval("#preset option", (os) => os.map((o) => ({ id: o.value, name: o.textContent })));
  check("picker lists the presets in order", JSON.stringify(options) === JSON.stringify(presets.map(({ id, name }) => ({ id, name }))), options);
  check("page opens on the first preset (gradient)", (await page.evaluate(() => window.shaderPad.presetId)) === presets[0].id);

  await page.mouse.move(980, 380); // over the picture, so mouse-driven presets have something to follow
  const seen = [];
  for (const preset of presets) {
    const before = await page.evaluate(() => window.shaderPad.lastCompile.id);
    await page.selectOption("#preset", preset.id);
    const state = await page.evaluate(() => ({
      r: window.shaderPad.lastCompile,
      source: window.shaderPad.getSource(),
      presetId: window.shaderPad.presetId,
      marks: document.querySelectorAll("#gutter .num.err").length,
      status: document.getElementById("status-text").textContent,
    }));
    check(`${preset.id}: picking it loads its code`, state.source === preset.source && state.presetId === preset.id);
    check(`${preset.id}: compiles cleanly`, state.r.ok && state.r.id === before + 1 && state.marks === 0 && state.status === "Compiled", state.r.log || undefined);

    await page.waitForTimeout(300);
    const a = await app.sample(await page.screenshot({ path: join(dir, `shaderpad-preset-${preset.id}.png`) }), PROBES);
    await page.waitForTimeout(1000);
    const b = await app.sample(await page.screenshot(), PROBES);
    check(`${preset.id}: is running (picture changes over time)`, differs(a, b, 3), { a, b });
    for (const other of seen) check(`${preset.id}: looks different from ${other.id}`, differs(a, other.sample));
    seen.push({ id: preset.id, sample: a });
  }

  // Ripples: pixels at the same distance from the mouse match, wherever the mouse is.
  await page.selectOption("#preset", "ripples");
  for (const [mx, my] of [[980, 380], [820, 230]]) {
    await page.mouse.move(mx, my);
    await page.waitForTimeout(150);
    // The mouse sits on a pixel boundary and pixel centres are at +0.5, so pixels mx-71 and
    // mx+70 (and rows my-71, my+70) are all exactly 70.5px from it. Steep rings make even a
    // 1px difference in distance visible, so the probes must be truly symmetric.
    const r = 70;
    const s = await app.sample(await page.screenshot(), { left: [mx - r - 1, my], right: [mx + r, my], up: [mx, my - r - 1], down: [mx, my + r], off: [mx + 37, my + 11] });
    const ring = [s.left, s.right, s.up, s.down];
    const same = ring.every((c) => c.every((v, i) => Math.abs(v - ring[0][i]) <= 6));
    check(`ripples: rings are centred on the mouse at (${mx}, ${my})`, same, s);
  }
  await page.mouse.down();
  await page.waitForTimeout(150);
  await page.screenshot({ path: join(dir, "shaderpad-preset-ripples-pressed.png") });
  await page.mouse.up();

  // Edits belong to the editor, not the preset: switching back restores the original.
  await page.selectOption("#preset", "gradient");
  await page.evaluate(() => window.shaderPad.setSource(window.shaderPad.getSource().replace("0.55", "0.9")));
  await page.selectOption("#preset", "plasma");
  await page.selectOption("#preset", "gradient");
  const restored = await page.evaluate(() => window.shaderPad.getSource());
  check("switching back to a preset restores its original code", restored === presets[0].source);

  // The hook, as a capture script would use it.
  const hook = await page.evaluate(() => {
    const r = window.shaderPad.loadPreset("plasma");
    let unknown = "";
    try {
      window.shaderPad.loadPreset("nope");
    } catch (e) {
      unknown = String(e.message);
    }
    return { ok: r.ok, picker: document.getElementById("preset").value, presetId: window.shaderPad.presetId, ids: window.shaderPad.presets.map((p) => p.id), unknown };
  });
  check("hook: loadPreset loads and selects it in the picker", hook.ok && hook.picker === "plasma" && hook.presetId === "plasma", hook);
  check("hook: presets lists the ids; unknown ids throw a clear error", hook.ids.join() === presets.map((p) => p.id).join() && /No preset "nope"/.test(hook.unknown), hook);

  check("no page errors", app.errors.length === 0, app.errors.length ? app.errors : undefined);
} finally {
  await app.close();
}

for (const c of checks) console.log(`${c.pass ? "PASS" : "FAIL"}  ${c.name}${c.detail !== undefined && !c.pass ? "  " + JSON.stringify(c.detail) : ""}`);
console.log(`screenshots: ${join(dir, "shaderpad-preset-*.png")}`);
if (checks.some((c) => !c.pass)) process.exitCode = 1;
