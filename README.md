# Shader Pad

[![CI](https://github.com/glenwrhodes/ShaderPad/actions/workflows/ci.yml/badge.svg)](https://github.com/glenwrhodes/ShaderPad/actions/workflows/ci.yml)

A live GLSL playground in the browser. Type a fragment shader in the dark code pane and watch it
run behind the code as you type, with errors marked on their lines, live uniform values and ten
presets to start from. Built with TypeScript, WebGL2 and Vite.

![Shader Pad: the code pane over the mouse-ripples preset, with live uniform values in the header](docs/screenshot.png)

## Quick start

You need [Node.js](https://nodejs.org/) 22.12 or newer.

```sh
git clone https://github.com/glenwrhodes/ShaderPad.git
cd ShaderPad
npm start
```

Then open <http://localhost:5173>. The first `npm start` installs the packages, so it takes a
little longer.

## Writing shaders

You write `main()` and set `fragColor`. Shader Pad recompiles about 300 ms after you stop typing.

```glsl
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  fragColor = vec4(uv, 0.5 + 0.5 * sin(uTime), 1.0);
}
```

- **Errors stay on their lines.** A line that doesn't compile turns red, with the compiler's
  message beside it, and the status bar shows the first error in full. The last working shader
  keeps running until the code compiles again.
- **The header shows the live uniforms.** The dim lines at the top of the pane are added above
  your code automatically. Each uniform shows the value sent to the GPU on the latest frame,
  updated five times a second.

| Uniform       | Type    | Value                                                                                                                                                        |
| ------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `uTime`       | `float` | Seconds since the page opened. **Pause** freezes it and **Reset** sets it back to 0.                                                                         |
| `uResolution` | `vec2`  | Size of the drawing buffer in pixels (device pixels, so doubled on a 2× screen).                                                                             |
| `uMouse`      | `vec3`  | `xy` is the pointer position in pixels, counted from the bottom left like `gl_FragCoord`; `z` is 1 while the button is held. It starts in the centre of the picture. |

`uMouse` only follows the pointer over the picture, so selecting code in the pane doesn't move it.
Hide the pane to use the whole window.

## Controls

| Key or button | What it does                                                                      |
| ------------- | --------------------------------------------------------------------------------- |
| <kbd>H</kbd>  | Hide or show the code pane, leaving just the shader (when not typing in the editor) |
| <kbd>Esc</kbd> | Leave the editor, so <kbd>H</kbd> works                                           |
| <kbd>Tab</kbd> | Indent by two spaces in the editor                                                |
| **Pause / Play** | Freeze `uTime` and carry on from the same value                                |
| **Reset**     | Set `uTime` back to 0                                                             |
| **Hide**      | Same as <kbd>H</kbd>. While hidden, hover the top-left corner for **Show code**   |
| **Preset**    | Load one of the ten presets (replaces the code in the editor)                    |
| Mouse         | Move over the picture to set `uMouse`; hold the button to set `uMouse.z` to 1     |

The status bar shows the frame rate and `uTime`, for example `60 fps · 12.34 s`.

## Presets

| #   | Preset             | What it shows                                                                    |
| --- | ------------------ | -------------------------------------------------------------------------------- |
| 1   | Gradient           | A red/green gradient whose colours drift, with a soft glow that follows the mouse |
| 2   | Plasma             | Four sine waves added together and coloured with a drifting cosine palette       |
| 3   | Mouse ripples      | Rings of water spreading from the pointer; hold the button for bigger waves       |
| 4   | Ray-marched sphere | A bumpy sphere found by ray marching, lit from wherever the mouse is             |
| 5   | Mandelbrot zoom    | Eases about 3,000× into a spiral on the edge of the set, then back out           |
| 6   | Voronoi cells      | Drifting points; every pixel takes the colour of the nearest one                 |
| 7   | Noise clouds       | Six layers of smooth noise drifting across a blue sky                            |
| 8   | Tunnel             | Angle and 1 / distance used as a twisting checkerboard you fly through           |
| 9   | Starfield          | Four layers of stars zooming outwards                                            |
| 10  | Truchet tiles      | Quarter-circle tiles that join into paths and re-roll over time                  |

Every preset is under 35 lines, with no line over 60 characters, so it fits the pane without
scrolling at 1920×1080. Presets with a centre (sphere, Mandelbrot, tunnel, starfield) place it to
the right of the code pane, so the pane doesn't cover it.

## Development

| Command                  | What it does                                                                |
| ------------------------ | --------------------------------------------------------------------------- |
| `npm start`              | Install packages if needed, then start the Vite dev server                  |
| `npm test`               | Unit tests (Vitest)                                                         |
| `npm run typecheck`      | TypeScript type check                                                       |
| `npm run build`          | Type check, then build the static site into `dist/`                         |
| `npm run check`          | Headless browser checks of the editor, mouse, presets, uniforms and controls |
| `npm run capture:readme` | Re-capture `docs/screenshot.png`                                            |

The headless checks drive the real app in a hidden Chromium with simulated typing, clicks and
mouse moves, and read pixels back from screenshots. They need a Chromium that Playwright can
use: run `npx playwright install chromium` once (on Windows, an installed Edge also works).

[GitHub Actions](.github/workflows/ci.yml) runs `npm ci`, the type check, the unit tests and the
build on Node 22 and 24 for every push. It only checks the code; nothing is released or deployed.

### Scripting

The page exposes `window.shaderPad` for capture scripts and the browser console:

```js
shaderPad.loadPreset("plasma");          // same as picking it; returns { ok, log, id, errors }
shaderPad.setSource("void main() { … }"); // put code in the editor and compile it now
shaderPad.getSource();                    // the code in the editor
shaderPad.lastCompile;                    // { ok, log, id, errors: [{ line, message }] }
shaderPad.uniforms;                       // { uTime, uResolution: [w, h], uMouse: [x, y, z] }
shaderPad.pause(); shaderPad.resume(); shaderPad.resetTime();
shaderPad.setPaneHidden(true);            // same as H
shaderPad.presets;                        // [{ id, name }, …] in picker order
```

### Layout

```text
src/
  main.ts            wires everything together; window.shaderPad
  renderer.ts        WebGL2: full-screen triangle, program swap, uniforms, frame loop
  editor.ts          textarea with line-number gutter and error marks
  shaderSource.ts    the header added above your code
  glslErrors.ts      reads the compiler log into errors on your line numbers
  uniformReadout.ts  formats the live uniform values for the header
  clock.ts  mouse.ts  fps.ts  debounce.ts  controls.ts  headerView.ts
  presets/           one file per preset
tests/               unit tests for the logic above
scripts/             start-up helper, headless checks and the screenshot capture
```

## Copyright

© 2026 Tiny Moosh Games Inc.
