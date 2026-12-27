// Headless check of the code pane, driven like a person would:
// 1. the default shader compiles;  2. typing a new number recompiles once after typing stops
// and changes the picture;  3. typing broken code keeps the last working shader running;
// 4. the window.shaderPad hook works.  Saves screenshots for each stage.
// Usage: node scripts/check-editor.mjs [outdir]
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openApp } from "./headless.mjs";

const dir = process.argv[2] ?? tmpdir();
const shot = (name) => join(dir, `shaderpad-editor-${name}.png`);
// A point on the shader, right of the code pane. With waveAmount 0.0 the shader is the
// pure gradient: red = x/width, green = 1 - y/height, blue = 0.
const P = { probe: [1180, 360] };
const expectedGradient = [Math.round((1180 / 1280) * 255), Math.round((1 - 360 / 720) * 255), 0];

const checks = [];
const check = (name, pass, detail) => checks.push({ name, pass: Boolean(pass), ...(detail !== undefined && { detail }) });
const near = (a, b, tol = 4) => a.every((v, i) => Math.abs(v - b[i]) <= tol);

/** Select `find` in the textarea and type `replacement` over it, key by key. */
async function typeOver(page, find, replacement) {
  const found = await page.evaluate((find) => {
    const ta = document.getElementById("code");
    const at = ta.value.indexOf(find);
    if (at < 0) return false;
    ta.focus();
    ta.setSelectionRange(at, at + find.length);
    return true;
  }, find);
  if (!found) throw new Error(`"${find}" not found in the editor`);
  await page.keyboard.type(replacement, { delay: 60 });
}

const app = await openApp();
const { page } = app;
try {
  await page.waitForFunction(() => window.shaderPad?.lastCompile);
  await page.waitForTimeout(400);
  const start = await page.evaluate(() => window.shaderPad.lastCompile);
  check("default shader compiles", start.ok, start.log || undefined);
  await page.screenshot({ path: shot("1-default") });

  // Change a number by typing.
  await typeOver(page, "waveAmount = 0.55", "waveAmount = 0.0");
  await page.waitForTimeout(700); // longer than the 300 ms pause
  const typed = await page.evaluate(() => window.shaderPad.lastCompile);
  check("typing recompiles once, after typing stops", typed.id === start.id + 1, { before: start.id, after: typed.id });
  check("edited shader compiles", typed.ok, typed.log || undefined);
  const afterEdit = await app.sample(await page.screenshot({ path: shot("2-edited") }), P);
  check("picture shows the edit (pure gradient)", near(afterEdit.probe, expectedGradient), { got: afterEdit.probe, expected: expectedGradient });

  // Break it by typing: an undeclared name.
  await typeOver(page, "waveAmount = 0.0", "waveAmount = oops");
  await page.waitForTimeout(700);
  const broken = await page.evaluate(() => ({ r: window.shaderPad.lastCompile, status: document.getElementById("status").textContent }));
  check("broken code reports failure", !broken.r.ok && broken.r.log.includes("oops"), broken.r.log.trim());
  check("status says it is still showing the last working shader", /last working/.test(broken.status), broken.status);
  const afterBreak = await app.sample(await page.screenshot({ path: shot("3-broken") }), P);
  check("last working shader stays on screen", near(afterBreak.probe, expectedGradient), { got: afterBreak.probe });

  // The hook, as a capture script would use it.
  const hook = await page.evaluate(() => {
    const sp = window.shaderPad;
    const bad = sp.setSource("void main() { fragColor = vec4(1.0, 0.0, 1.0); }");
    const good = sp.setSource("void main() { fragColor = vec4(0.1, 0.2, 0.9, 1.0); }");
    return { bad: bad.ok, good: good.ok, sourceRoundTrips: sp.getSource().includes("0.1, 0.2, 0.9"), last: sp.lastCompile.ok };
  });
  check("hook: setSource compiles immediately and returns the result", hook.bad === false && hook.good === true && hook.last === true, hook);
  check("hook: getSource returns the editor text", hook.sourceRoundTrips);
  await page.waitForTimeout(200);
  const afterHook = await app.sample(await page.screenshot({ path: shot("4-hook") }), P);
  check("picture shows the shader set through the hook", near(afterHook.probe, [26, 51, 230]), { got: afterHook.probe });

  // Compile warnings from the deliberate failures are expected; real page errors are not.
  check("no page errors", app.errors.length === 0, app.errors.length ? app.errors : undefined);
} finally {
  await app.close();
}

for (const c of checks) console.log(`${c.pass ? "PASS" : "FAIL"}  ${c.name}${c.detail !== undefined ? "  " + JSON.stringify(c.detail) : ""}`);
console.log(`screenshots: ${shot("*")}`);
if (checks.some((c) => !c.pass)) process.exitCode = 1;
