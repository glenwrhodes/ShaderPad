// Headless check of the polish controls, driven with real clicks and key presses:
// Pause freezes uTime (header, footer readout and picture) until Play; Reset sets it to 0;
// the FPS readout runs; H hides the pane outside the editor (and types "h" inside it);
// Esc leaves the editor; the hidden pane leaves just the shader; the copyright line shows;
// and the bar and every preset fit the pane at 1280 and 1920 wide.
// Usage: node scripts/check-polish.mjs [outdir]
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openApp } from "./headless.mjs";

const dir = process.argv[2] ?? tmpdir();
const checks = [];
const check = (name, pass, detail) => checks.push({ name, pass: Boolean(pass), ...(detail !== undefined && { detail }) });
const SETTLE = 350; // > one 200 ms readout refresh plus a frame
const GRID = {};
for (let gx = 0; gx < 6; gx++) for (let gy = 0; gy < 4; gy++) GRID[`g${gx}_${gy}`] = [700 + gx * 100, 80 + gy * 170];
const same = (a, b) => Object.keys(a).every((k) => a[k].every((v, i) => v === b[k][i]));
const luma = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;

async function readouts(page) {
  return page.evaluate(() => ({
    header: document.querySelector('.uval[data-uniform="uTime"]').textContent,
    meter: document.getElementById("meter").textContent,
    meterPaused: document.getElementById("meter").classList.contains("paused"),
    button: document.getElementById("pause").textContent,
    hook: window.shaderPad.uniforms.uTime,
  }));
}

// ---- 1280x720: controls ----
{
  const app = await openApp();
  const { page } = app;
  try {
    await page.waitForFunction(() => window.shaderPad?.lastCompile);
    await page.waitForTimeout(800);

    // FPS and time readout
    const r0 = await readouts(page);
    check("readout shows fps and time", /^\d+ fps · \d+\.\d\d s$/.test(r0.meter) && (await page.evaluate(() => window.shaderPad.fps)) > 0, r0.meter);
    check("copyright line shows in the pane", (await page.textContent(".pane-copyright")) === "© 2026 Tiny Moosh Games Inc.");
    await page.screenshot({ path: join(dir, "shaderpad-polish-1280.png") });

    // Pause: uTime freezes in the header, the readout, the hook and the picture.
    await page.click("#pause");
    await page.waitForTimeout(SETTLE);
    const p1 = await readouts(page);
    const pic1 = await app.sample(await page.screenshot({ path: join(dir, "shaderpad-polish-paused.png") }), GRID);
    await page.waitForTimeout(1000);
    const p2 = await readouts(page);
    const pic2 = await app.sample(await page.screenshot(), GRID);
    check("Pause freezes uTime in the header", p1.header === p2.header, { before: p1.header, after: p2.header });
    check("Pause freezes the hook value too", p1.hook === p2.hook);
    check("readout says paused (in gold) with the frozen time", p2.meter === `paused · ${p2.header} s` && p2.meterPaused, p2.meter);
    check("button turns into Play", p2.button === "Play");
    check("picture freezes while paused", same(pic1, pic2));

    // Play: carries on from the frozen value, no jump.
    const frozen = Number(p2.header);
    await page.click("#pause");
    await page.waitForTimeout(SETTLE);
    const p3 = await readouts(page);
    check("Play carries on from the frozen time (no jump)", Number(p3.header) >= frozen && Number(p3.header) < frozen + 0.6, { frozen, now: p3.header });
    check("button turns back into Pause and readout shows fps", p3.button === "Pause" && /fps/.test(p3.meter));
    await page.waitForTimeout(500);
    check("uTime counts again after Play", Number((await readouts(page)).header) > Number(p3.header));

    // Reset while running, then while paused.
    await page.click("#reset");
    await page.waitForTimeout(SETTLE);
    const r1 = Number((await readouts(page)).header);
    check("Reset sets uTime back to about 0", r1 < 0.5, r1);
    await page.click("#pause");
    await page.click("#reset");
    await page.waitForTimeout(SETTLE + 300);
    const r2 = await readouts(page);
    check("Reset while paused shows 0.00 and stays paused", r2.header === "0.00" && r2.meter === "paused · 0.00 s", r2);
    await page.click("#pause"); // resume for the rest

    // H outside the editor hides the pane: just the shader is left.
    const visiblePic = await app.sample(await page.screenshot(), { inPane: [300, 300] });
    await page.mouse.click(1000, 400); // focus the page, not the editor
    await page.keyboard.press("h");
    await page.waitForTimeout(SETTLE);
    const hidden = await page.evaluate(() => ({
      pane: getComputedStyle(document.getElementById("pane")).visibility,
      showBtnOpacity: getComputedStyle(document.getElementById("show-pane")).opacity,
      hook: window.shaderPad.paneHidden,
    }));
    const hiddenPic = await app.sample(await page.screenshot({ path: join(dir, "shaderpad-polish-hidden.png") }), { inPane: [300, 300] });
    check("H hides the pane", hidden.pane === "hidden" && hidden.hook, hidden);
    check("where the pane was, the shader now shows (much brighter)", luma(hiddenPic.inPane) > luma(visiblePic.inPane) + 40, { visible: visiblePic.inPane, hidden: hiddenPic.inPane });
    check("the Show code button stays invisible unless hovered", hidden.showBtnOpacity === "0");
    await page.mouse.move(300, 300);
    await page.waitForTimeout(100);
    const u = await page.evaluate(() => window.shaderPad.uniforms.uMouse);
    check("with the pane hidden, the mouse reaches the shader there", Math.round(u[0]) === 300 && Math.round(u[1]) === 420, u);

    await page.keyboard.press("h");
    await page.waitForTimeout(SETTLE);
    check("H again brings the pane back", (await page.evaluate(() => getComputedStyle(document.getElementById("pane")).visibility)) === "visible");

    // H inside the editor types an "h"; Esc leaves the editor so H works again.
    const before = await page.evaluate(() => window.shaderPad.getSource());
    await page.click("#code");
    await page.keyboard.press("End");
    await page.keyboard.press("h");
    const typed = await page.evaluate(() => ({ src: window.shaderPad.getSource(), hidden: window.shaderPad.paneHidden }));
    check('H in the editor types "h" and leaves the pane alone', typed.src.length === before.length + 1 && typed.src.includes("h") && !typed.hidden);
    await page.keyboard.press("Escape");
    await page.keyboard.press("h");
    await page.waitForTimeout(SETTLE);
    check("Esc leaves the editor, then H hides the pane", await page.evaluate(() => window.shaderPad.paneHidden));
    check("hiding takes focus out of the editor", await page.evaluate(() => document.activeElement !== document.getElementById("code")));

    // The Hide button and the (hovered) Show code button.
    await page.hover("#show-pane");
    await page.waitForTimeout(250);
    check("hovering the corner reveals Show code", (await page.evaluate(() => getComputedStyle(document.getElementById("show-pane")).opacity)) === "1");
    await page.click("#show-pane");
    await page.waitForTimeout(SETTLE);
    check("Show code brings the pane back", !(await page.evaluate(() => window.shaderPad.paneHidden)));
    await page.click("#hide");
    await page.waitForTimeout(SETTLE);
    check("Hide button hides the pane", await page.evaluate(() => window.shaderPad.paneHidden));

    check("no page errors (1280)", app.errors.length === 0, app.errors.length ? app.errors : undefined);
  } finally {
    await app.close();
  }
}

// ---- Layout at both recording sizes ----
for (const [w, h] of [[1280, 720], [1920, 1080]]) {
  const app = await openApp({ width: w, height: h });
  const { page } = app;
  try {
    await page.waitForFunction(() => window.shaderPad?.lastCompile);
    const bar = await page.evaluate(() => {
      const bar = document.querySelector(".pane-bar");
      const pane = document.getElementById("pane").getBoundingClientRect();
      const sel = document.getElementById("preset").getBoundingClientRect();
      const tops = [...bar.children].map((c) => Math.round(c.getBoundingClientRect().top));
      return { overflow: bar.scrollWidth > bar.clientWidth, selectInside: sel.right <= pane.right - 8, oneRow: Math.max(...tops) - Math.min(...tops) < 12 };
    });
    check(`${w}x${h}: buttons and preset picker fit on one row`, !bar.overflow && bar.selectInside && bar.oneRow, bar);

    if (h === 1080) {
      const fits = await page.evaluate(() =>
        window.shaderPad.presets.flatMap(({ id }) => {
          window.shaderPad.loadPreset(id);
          const ta = document.getElementById("code");
          return ta.scrollHeight > ta.clientHeight ? [id] : [];
        }),
      );
      check("1920x1080: every preset fits the editor without scrolling", fits.length === 0, fits);
      await page.evaluate(() => window.shaderPad.loadPreset("sphere"));
      await page.waitForTimeout(300);
      await page.screenshot({ path: join(dir, "shaderpad-polish-1920.png") });
    }
    check(`${w}x${h}: no page errors`, app.errors.length === 0, app.errors.length ? app.errors : undefined);
  } finally {
    await app.close();
  }
}

for (const c of checks) console.log(`${c.pass ? "PASS" : "FAIL"}  ${c.name}${c.detail !== undefined ? "  " + JSON.stringify(c.detail) : ""}`);
console.log(`screenshots: ${join(dir, "shaderpad-polish-*.png")}`);
if (checks.some((c) => !c.pass)) process.exitCode = 1;
