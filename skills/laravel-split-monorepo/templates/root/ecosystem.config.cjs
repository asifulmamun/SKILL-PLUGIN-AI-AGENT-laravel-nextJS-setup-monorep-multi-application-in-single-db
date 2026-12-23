// PM2 process file (only when the user chose PM2 at setup). Ports come from
// package.json > devServers.apps: `prodPort` if set, else `port`. Folder = `path` if set, else the key.
//   pnpm pm2:start   ->  pm2 start ecosystem.config.cjs --env production
//   pnpm pm2:reload  ->  zero-downtime reload after a deploy (pnpm build first)
//   pm2 save && pm2 startup   (once on the server, so processes come back after a reboot)
//
// What runs under PM2:
// - kind "next" with "mode": "server"  -> next start on its port (static export needs no process).
// - kind "laravel" with "queue": true  -> php artisan queue:work (one worker; raise "instances").
// - kind "laravel" with "scheduler": true -> php artisan schedule:work.
// Laravel's HTTP side runs under php-fpm / Apache / LiteSpeed, never under PM2 or artisan serve.
const path = require("node:path");
const pkg = require("./package.json");

const host = pkg.devServers?.host ?? "0.0.0.0";
const apps = pkg.devServers?.apps ?? {};
const list = [];

for (const [key, app] of Object.entries(apps)) {
  const cwd = path.join(__dirname, app.path ?? key);
  const name = `${pkg.name}-${key}`;

  if (app.kind === "next" && app.mode === "server") {
    list.push({
      name,
      cwd,
      script: "node_modules/next/dist/bin/next",
      args: `start --hostname ${host} --port ${app.prodPort ?? app.port}`,
      instances: app.instances ?? 1,
      exec_mode: (app.instances ?? 1) > 1 ? "cluster" : "fork",
      max_memory_restart: app.maxMemory ?? "512M",
      env_production: { NODE_ENV: "production" },
    });
  }

  if (app.kind === "laravel" && app.queue) {
    list.push({
      name: `${name}-queue`,
      cwd,
      script: "artisan",
      interpreter: "php",
      args: "queue:work --sleep=3 --tries=3 --max-time=3600",
      instances: app.queueWorkers ?? 1,
      autorestart: true,
    });
  }

  if (app.kind === "laravel" && app.scheduler) {
    list.push({ name: `${name}-scheduler`, cwd, script: "artisan", interpreter: "php", args: "schedule:work", autorestart: true });
  }
}

module.exports = { apps: list };
