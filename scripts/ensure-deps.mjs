// Runs before `npm start`: installs packages on first run so one command is enough.
import { existsSync } from "node:fs";
import { execSync } from "node:child_process";

if (!existsSync("node_modules/vite")) {
  console.log("Installing packages (first run only)...");
  execSync("npm install", { stdio: "inherit" });
}
