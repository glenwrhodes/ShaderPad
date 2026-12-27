// Runs before `npm start` so one command is enough on a fresh clone:
// checks the Node version, then installs packages on the first run.
import { existsSync } from "node:fs";
import { execSync } from "node:child_process";

const [major, minor] = process.versions.node.split(".").map(Number);
const atLeast = (M, m) => major > M || (major === M && minor >= m);

if (!atLeast(20, 19)) {
  console.error(`Shader Pad needs Node.js 22.12 or newer; this is ${process.versions.node}. Get it from https://nodejs.org/`);
  process.exit(1);
}
if (!atLeast(22, 12)) {
  console.warn(`Note: Node.js ${process.versions.node} can run the app, but the tests need 22.12 or newer.`);
}

if (!existsSync("node_modules/vite")) {
  // npm ci installs exactly what package-lock.json lists and never rewrites it.
  const cmd = existsSync("package-lock.json") ? "npm ci" : "npm install";
  console.log(`Installing packages (first run only): ${cmd}`);
  execSync(cmd, { stdio: "inherit" });
}
