// Central dev-server settings from the root package.json > "devServers".
// Change host/ports/apps there only; every app reads them through scripts/run.mjs.
//
// "devServers": {
//   "host": "0.0.0.0",
//   "apps": {                                   one entry per app key (same key as dev:<key>)
//     "frontend": { "kind": "next", "port": 3000, "api": "app" },   api = key of the Laravel app it calls
//     "app":      { "kind": "laravel", "port": 8000 },
//     "admin":    { "kind": "laravel", "port": 8001, "vitePort": 5173 }
//   }
// }
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const rootPkg = JSON.parse(readFileSync(fileURLToPath(new URL("../package.json", import.meta.url)), "utf8"));

export const devServers = {
  host: rootPkg.devServers?.host ?? "0.0.0.0",
  apps: rootPkg.devServers?.apps ?? {},
};

/** Environment variables each app's own dev script understands. */
export function envFor(key) {
  const { host, apps } = devServers;
  const app = apps[key];
  if (!app) throw new Error(`Unknown app "${key}". Known: ${Object.keys(apps).join(", ")} (package.json > devServers.apps).`);

  if (app.kind === "next") {
    // next dev reads PORT; NEXT_PUBLIC_API_PORT tells the browser where its API app listens.
    const api = apps[app.api];
    return { PORT: String(app.port), ...(api ? { NEXT_PUBLIC_API_PORT: String(api.port) } : {}) };
  }
  // php artisan serve reads SERVER_HOST / SERVER_PORT (process env beats .env); Vite reads VITE_PORT.
  return { SERVER_HOST: host, SERVER_PORT: String(app.port), ...(app.vitePort ? { VITE_PORT: String(app.vitePort) } : {}) };
}
