// Prints the local and LAN URLs before `pnpm dev:all` starts the servers.
import os from "node:os";
import { devServers } from "./config.mjs";

const { host, apps } = devServers;
const lan = Object.values(os.networkInterfaces())
  .flat()
  .filter((a) => a && a.family === "IPv4" && !a.internal)
  .map((a) => a.address);

const row = (name, port) =>
  `  ${name.padEnd(12)} http://localhost:${port}` + (host === "0.0.0.0" ? lan.map((ip) => `   http://${ip}:${port}`).join("") : "");

console.log(`\nDev servers (bound to ${host}; change in package.json > devServers.apps):`);
for (const [key, app] of Object.entries(apps)) console.log(row(key, app.port));
console.log(host === "0.0.0.0" && lan.length ? "\nOpen the LAN address from another device on the same network.\n" : "");
