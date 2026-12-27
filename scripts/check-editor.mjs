// Headless check of the code pane, driven like a person would:
// 1. the default shader compiles;  2. typing "0" over 0.55, then pausing, marks line 12 with
//    the compiler's message while the last working shader keeps running;  3. typing ".0"
//    clears the mark and the picture shows the edit;  4. marks line up with the gutter and the
//    text, also after scrolling;  5. the window.shaderPad hook works.  Saves screenshots.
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
const PAUSE = 700; // longer than the 300 ms recompile delay

const checks = [];
const check = (name, pass, detail) => checks.push({ name, pass: Boolean(pass), ...(detail !== undefined && { detail }) });
const near = (a, b, tol = 4) => a.every((v, i) => Math.abs(v - b[i]) <= tol);

/** Select `find` in the textarea (or put the caret after it) and type over it, key by key. */
async function typeAt(page, find, replacement, { after = false } = {}) {
  const found = await page.evaluate(
    ({ find, after }) => {
      const ta = document.getElementById("code");
      const at = ta.value.indexOf(find);
      if (at < 0) return false;
      ta.focus();
      if (after) ta.setSelectionRange(at + find.length, at + find.length);
      else ta.setSelectionRange(at, at + find.length);
      return true;
    },
    { find, after },
  );
  if (!found) throw new Error(`"${find}" not found in the editor`);
  await page.keyboard.type(replacement, { delay: 60 });
}

/** What the editor is showing: marked gutter numbers, marked rows and their messages. */
const marks = (page) =>
  page.evaluate(() => {
    const nums = [...document.querySelectorAll("#gutter .num")];
    const rows = [...document.querySelectorAll("#backdrop .row")];
    return {
      gutterLines: nums.length,
      gutterMarked: nums.filter((n) => n.classList.contains("err")).map((n) => Number(n.textContent)),
      rowsMarked: rows.flatMap((r, i) => (r.classList.contains("err") ? [i + 1] : [])),
      messages: [...document.querySelectorAll("#backdrop .msg")].map((m) => m.textContent),
      status: document.getElementById("status-text").textContent,
      note: document.getElementById("status-note").textContent,
    };
  });

/** Screen tops of gutter number n, backdrop row n and textarea line n (from its metrics). */
const linePositions = (page, n) =>
  page.evaluate((n) => {
    const ta = document.getElementById("code");
    const cs = getComputedStyle(ta);
    const textTop = ta.getBoundingClientRect().top + parseFloat(cs.paddingTop) + (n - 1) * parseFloat(cs.lineHeight) - ta.scrollTop;
    return {
      gutter: document.querySelectorAll("#gutter .num")[n - 1].getBoundingClientRect().top,
      row: document.querySelectorAll("#backdrop .row")[n - 1].getBoundingClientRect().top,
      text: textTop,
      visible: textTop > ta.getBoundingClientRect().top && textTop < ta.getBoundingClientRect().bottom,
    };
  }, n);
const aligned = (p) => Math.abs(p.gutter - p.text) < 1 && Math.abs(p.row - p.text) < 1;

const app = await openApp();
const { page } = app;
try {
  await page.waitForFunction(() => window.shaderPad?.lastCompile);
  await page.waitForTimeout(400);
  const start = await page.evaluate(() => window.shaderPad.lastCompile);
  check("default shader compiles", start.ok, start.log || undefined);
  const m0 = await marks(page);
  const lineCount = await page.evaluate(() => window.shaderPad.getSource().split("\n").length);
  check("gutter numbers every line, nothing marked", m0.gutterLines === lineCount && m0.gutterMarked.length === 0 && m0.rowsMarked.length === 0, { ...m0, lineCount });
  await page.screenshot({ path: shot("1-default") });

  // The user's run: "0" over 0.55, then a pause -> int into float doesn't compile.
  await typeAt(page, "waveAmount = 0.55", "waveAmount = 0");
  await page.waitForTimeout(PAUSE);
  const half = await page.evaluate(() => window.shaderPad.lastCompile);
  const m1 = await marks(page);
  check("lone 0 doesn't compile and is reported on line 12", !half.ok && half.errors.some((e) => e.line === 12), half.errors);
  check("line 12 is marked in the gutter and the code", m1.gutterMarked.join() === "12" && m1.rowsMarked.join() === "12", m1);
  check("the compiler's message is shown beside the line", m1.messages.length === 1 && m1.messages[0] === half.errors[0].message, m1.messages);
  check("status gives the line and message", m1.status.startsWith("Line 12: ") && /last working/.test(m1.note), { status: m1.status, note: m1.note });
  check("marked row lines up with gutter and text", aligned(await linePositions(page, 12)), await linePositions(page, 12));
  const halfPic = await app.sample(await page.screenshot({ path: shot("2-error") }), P);
  check("last working shader keeps running (not the plain gradient)", !near(halfPic.probe, expectedGradient, 10), halfPic.probe);

  // Finish typing ".0" -> it compiles, the mark clears, the picture shows the edit.
  await typeAt(page, "waveAmount = 0", ".0", { after: true });
  await page.waitForTimeout(PAUSE);
  const fixed = await page.evaluate(() => window.shaderPad.lastCompile);
  const m2 = await marks(page);
  check("fixing it compiles", fixed.ok && fixed.errors.length === 0, fixed.log || undefined);
  check("fixing it clears the marks and message", m2.gutterMarked.length === 0 && m2.rowsMarked.length === 0 && m2.messages.length === 0 && m2.status === "Compiled", m2);
  const fixedPic = await app.sample(await page.screenshot({ path: shot("3-fixed") }), P);
  check("picture shows the edit (pure gradient)", near(fixedPic.probe, expectedGradient), { got: fixedPic.probe, expected: expectedGradient });

  // A long shader with an error far down: scroll to it, marks must still line up.
  const long = await page.evaluate(() => {
    const lines = ["void main() {"];
    for (let i = 2; i < 50; i++) lines.push(`  float v${i} = ${i}.0;`);
    lines.push("  fragColor = vec4(nope, 1.0);", "}"); // line 50
    const r = window.shaderPad.setSource(lines.join("\n"));
    const ta = document.getElementById("code");
    ta.scrollTop = 50 * 23 - ta.clientHeight / 2;
    ta.dispatchEvent(new Event("scroll"));
    return r.errors;
  });
  await page.waitForTimeout(100);
  const pos50 = await linePositions(page, 50);
  check("error on line 50 is found", long.some((e) => e.line === 50), long);
  check("after scrolling, line 50's mark is visible and lines up", pos50.visible && aligned(pos50), pos50);
  await page.screenshot({ path: shot("4-scrolled") });

  // The hook, as a capture script would use it.
  const hook = await page.evaluate(() => {
    const sp = window.shaderPad;
    const bad = sp.setSource("void main() { fragColor = vec4(1.0, 0.0, 1.0); }");
    const good = sp.setSource("void main() { fragColor = vec4(0.1, 0.2, 0.9, 1.0); }");
    return { bad: bad.ok, badErrors: bad.errors, good: good.ok, sourceRoundTrips: sp.getSource().includes("0.1, 0.2, 0.9"), last: sp.lastCompile.ok };
  });
  check("hook: setSource compiles immediately and returns errors", hook.bad === false && hook.badErrors[0]?.line === 1 && hook.good === true && hook.last === true, hook);
  check("hook: getSource returns the editor text", hook.sourceRoundTrips);
  await page.waitForTimeout(200);
  const afterHook = await app.sample(await page.screenshot({ path: shot("5-hook") }), P);
  check("picture shows the shader set through the hook", near(afterHook.probe, [26, 51, 230]), { got: afterHook.probe });

  check("no page errors", app.errors.length === 0, app.errors.length ? app.errors : undefined);
} finally {
  await app.close();
}

for (const c of checks) console.log(`${c.pass ? "PASS" : "FAIL"}  ${c.name}${c.detail !== undefined ? "  " + JSON.stringify(c.detail) : ""}`);
console.log(`screenshots: ${shot("*")}`);
if (checks.some((c) => !c.pass)) process.exitCode = 1;
