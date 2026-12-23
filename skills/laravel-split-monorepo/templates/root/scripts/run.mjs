// Usage: node scripts/run.mjs <app-key> <command...>
// Runs an app's own script with the central host/ports from package.json > devServers.apps.
import { spawn } from "node:child_process";
import { envFor } from "./config.mjs";

const [key, ...command] = process.argv.slice(2);
if (!key || command.length === 0) {
  console.error("Usage: node scripts/run.mjs <app-key> <command...>");
  process.exit(1);
}

// shell: true so pnpm/composer resolve on Windows (.cmd); keep arguments free of shell quoting.
const child = spawn(command.join(" "), {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, ...envFor(key) },
});

for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
