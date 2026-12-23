---
name: laravel-split-monorepo
description: Set up or restructure a pnpm monorepo of 1..N Laravel apps and Next.js frontends (static export or server) on one database (ports, LAN, env, storage, PM2, docs). Project start or new app only.
disable-model-invocation: true
---

# Laravel split monorepo (1..N Laravel apps + 1..N Next.js frontends, one database)

Architecture blueprint. Each product's own logic (tables, features, flows) is **not** part of this
skill: decide it per project with the user.

## Pick your layout first (ask the user)

| Case | Apps | What to skip |
|---|---|---|
| **Single** | one Laravel app `app/` (Blade admin + `/api/v1` in the same app, or API only) + one Next.js frontend | `packages/core`, `templates/testing/TestCase.php.stub`, portal blocks, cross-app cache/morph-map rules. The Laravel app owns its migrations. Keep root scripts, ports, LAN, storage, usage guard, docs. |
| **Split** | admin (Blade, owns migrations) + API (JWT) + frontend | nothing; this is the default below |
| **Multi** | several Blade apps (admin, portals per account type) + one or more API apps + several frontends | nothing; repeat the per-app rows for each app |

**Single recipe** (tested): root `package.single.json` → `package.json`, `pnpm-workspace.single.yaml` →
`pnpm-workspace.yaml`. Every stub that says `{{Vendor}}\Core\...` goes under `app/` with
`{{Vendor}}\Core` replaced by `App` (`App\Support\StorageConfig`, `App\Services\Uploads`,
`App\Models\ActivityLog`...); end-user fields (`status`, `isActive()`) go on the skeleton's own
`App\Models\User` (Laravel 13 lists fillable in `#[Fillable([...])]`: add `status` there).
`tests/TestCase.php` = the spatie `AdminTestCase.php.stub` (already has the `withToken()` fix).
Drop the `portal` block from `config/permissions.php` and from `protected_roles`.

**Ask in the same message (setup questions):**
1. Layout: Single, Split or Multi (above).
2. Each Next.js frontend: **static export** (Cloudflare Pages / any static host, no Node server,
   per-record titles only on the client) or **server build** (`next start` on a VPS/Node host,
   full SEO with `generateMetadata`)? Default `export` when they don't choose. Explain the trade-off
   in two lines (table in `nextjs-page-standard`).
3. Hosting for each Laravel app (cPanel/shared, VPS nginx + php-fpm, other) and for each frontend.
4. **PM2:** needed? Yes when a frontend is `server`, or Laravel queue workers / scheduler should run
   as long-lived processes on a VPS; no on Cloudflare Pages / cPanel-only setups (cron
   `schedule:run` instead). Production ports if they differ from dev (`prodPort`).
5. Site name and tagline (default `<title>` and description), production domain(s).
Record every answer in AGENTS.md (app table: mode, host, PM2, ports) and README (section 7c).

Start Single when unsure; moving to Split later means: create `packages/core`, move shared models
and services there, split routes into a new app, keep migrations where they are.

Related skills (use them instead of re-inventing): `laravel-spatie-permission` (roles and
permissions for every Blade app), `laravel-jwt-refresh-auth` (API auth + frontend client),
`laravel-staff-activity-log` (staff-only audit log), `nextjs-static-i18n-theme` (cookie i18n,
no-flash theme).

## 0. Usage guard (always first)

- Use only the included limit (plan, Duet, or the agent's cap). Check usage before big steps; if the
  next step needs extra (paid) usage or the limit is near, stop at a clean point and ask. Extra usage
  only when the current prompt explicitly allows it, for that prompt only.
- Install the per-prompt hook `templates/root/.claude/hooks/prompt-guard.mjs` + `settings.json`
  in every project (same hook as `entry-skill`).

## When to use with `agentic-setup`

- **First setup of a project:** run this skill for the structure, THEN follow the `agentic-setup`
  skill for AGENTS.md, CLAUDE.md, docs, skills, tasks and logs (its rules on root-only docs, task/log
  files and never committing apply).
- **After setup:** do not run `agentic-setup` again; use the project's own AGENTS.md and skills.
  Come back to this skill only for structural changes (new app, ports, storage, Boost).

## 1. Layout and responsibilities

```
<project>/
├── package.json            pnpm root: scripts + "devServers.apps" (host, ports)  ← single place for ports
├── pnpm-workspace.yaml     packages: frontend, admin
├── scripts/                config.mjs, run.mjs, dev-urls.mjs (templates/root/scripts)
├── AGENTS.md CLAUDE.md .claude/ docs/   all agent config, docs, tasks, logs (root only)
├── .mcp.json               Laravel Boost MCP → php admin/artisan boost:mcp
├── packages/core/          shared PHP (composer path repo): models, enums, services, StorageConfig, Uploads
├── admin/                  Laravel: Blade components + Alpine + Tailwind; session auth (admins table);
│                           owns ALL migrations + seeders; light theme
├── app/                    Laravel: API only (/api/v1), JWT for end users; NO migrations folder; NO Spatie
├── portal/                 optional Laravel Blade app for a second account type (own guard, own port,
│                           own vendor, NO migrations); one folder per portal
├── frontend/               Next.js: static export (default) or server build, Tailwind, light + dark
└── shared-storage/         local uploads shared by both Laravel apps (git-ignored)
```

App registry (Multi): every app has a short key (`admin`, `api`, `portal_agent`, `web`, `web_admin`...).
The same key is used in `package.json > devServers.apps`, root scripts
(`dev:<key>`), `CACHE_PREFIX`/`SESSION_COOKIE`/`DB_QUEUE`, and the root `AGENTS.md` app table
(key, path, tech, guard, port, who uses it, which API a frontend calls). Adding an app = one row
in each of those places, done together.

Rules:
- Folder names are free (e.g. `app_user`, `app_admin`, `app_portal`, `app_user_frontend`); update
  `pnpm-workspace.yaml`, root scripts, `devServers.apps`, `.mcp.json` and test paths together.
- One database for all Laravel apps. Migrations only in `admin/database/migrations`.
  Other apps' tests use `templates/testing/TestCase.php.stub` (registers the admin migrations path on
  the migrator; overriding `migrateFreshUsing()` in a base TestCase is silently ignored).
- Default DB convention (confirm with the user): no foreign keys, no Eloquent relations; manual links
  by id/public id; index every lookup column.
- Code both apps need goes into `packages/core` (`"repositories": [{"type":"path","url":"../packages/core","options":{"symlink":true}}]`, give core a `"version"`).
- Sub-folders get **pointer-only** `AGENTS.md` / `CLAUDE.md` that send agents to the root files.
  Generators that write agent files (e.g. `next dev` → `agentRules: false`, `boost:install` → skip
  guidelines) must be turned off.

## 2. Root orchestration (pnpm only)

Copy `templates/root/*` (rename `gitignore.txt` → `.gitignore`, drop `.stub`, replace `<project>` and `{{Vendor}}`).
`package.json` + `pnpm-workspace.yaml` are the Split set (frontend, app, admin); Single uses the
`*.single.*` files; Multi starts from Split and adds rows.

- `package.json > devServers.apps` is the only place for ports, one entry per app key:
  `"frontend": { "kind": "next", "port": 3000, "api": "app" }`, `"app": { "kind": "laravel", "port": 8000 }`,
  `"admin": { "kind": "laravel", "port": 8001, "vitePort": 5173 }`. Optional keys: `"mode": "export" | "server"`
  (next), `"prodPort"`, `"path"` (folder when it differs from the key), `"queue": true`,
  `"scheduler": true`, `"instances"` (read by `ecosystem.config.cjs`, section 7c). A portal or second frontend is one
  more entry (`"portal": { "kind": "laravel", "port": 8002, "vitePort": 5174 }`) plus its `dev:<key>`,
  `build:<key>`, `test:php` and `pnpm-workspace.yaml` lines. `scripts/*.mjs` need no edit.
- `scripts/run.mjs <key> <cmd>` runs that app's OWN script with env from `scripts/config.mjs`:
  next → `PORT`, `NEXT_PUBLIC_API_PORT` (port of its `api` app); laravel → `SERVER_HOST`,
  `SERVER_PORT`, `VITE_PORT` (if `vitePort`). Process env beats `.env`, so the root always wins;
  alone, each app uses its `.env` defaults. Keep `run.mjs` arguments free of shell quoting.
- Scripts: `setup`, `dev:all`/`dev` (concurrently, `--kill-others-on-fail`), `dev:frontend|app|admin`,
  `build`, `lint`, `test`, `test:php`. `preinstall: npx only-allow pnpm`; commit `pnpm-lock.yaml`,
  ignore npm/yarn lockfiles.
- Workspace package names must match the root filters: frontend `<project>-frontend`, each Laravel
  app with Vite `<project>-<key>` (add `"name"` to its `package.json`; the skeleton has none).
- App-level scripts (the root only calls these):
  - frontend: `templates/frontend/package.scripts.json` (`dev` = `next dev --hostname 0.0.0.0`, port
    from `PORT`; `typecheck` = `tsc --noEmit`, which the root `lint` calls).
  - app/composer.json: `"dev": ["Composer\\Config::disableProcessTimeout", "@php artisan serve"]`.
  - admin/composer.json: `"dev": ["Composer\\Config::disableProcessTimeout", "pnpm exec concurrently --kill-others-on-fail --names serve,vite \"php artisan serve\" \"pnpm run dev\""]` (+ `concurrently` in admin devDependencies).

## 2b. Create the apps (exact steps, Laravel 13 + Next.js 16)

- Laravel: `composer create-project laravel/laravel <folder>` per app. Replace the skeleton's
  `composer.json > scripts.dev` (it runs `php artisan dev`) with the one above.
- API app routes: the skeleton has no `routes/api.php`. Add it and `api:` + `apiPrefix: 'api/v1'` in
  `bootstrap/app.php` (`templates/app/bootstrap-app.snippet.stub`). Never `php artisan install:api`
  (it installs Sanctum).
- Frontend: `pnpm dlx create-next-app@latest frontend --ts --tailwind --eslint --app --src-dir
  --import-alias "@/*" --use-pnpm --yes --skip-install --disable-git`, then:
  1. delete `frontend/pnpm-workspace.yaml` (a nested workspace breaks the root one; its
     `ignoredBuiltDependencies` are already in the root template) and `frontend/AGENTS.md`;
  2. set the package name and scripts from `templates/frontend/package.scripts.json`, drop its
     `packageManager` (the root has it);
  3. replace `next.config.ts` with the template. Keep the `turbopack.rules` Tailwind loader (without
     it the build passes but no Tailwind class is generated) and never keep `cacheComponents` /
     `partialPrefetching` (the build fails with `output: "export"`).
  4. **Fonts: system stack by default, no Google or CDN fonts.** Remove the `next/font/google`
     import and the `Geist`/`Geist_Mono` setup from `src/app/layout.tsx` (use
     `templates/frontend/layout.tsx`, or `layout-head.tsx` of `nextjs-static-i18n-theme`), and in
     `globals.css` set `--font-sans`/`--font-mono` to the system stacks from
     `templates/frontend/fonts.css.txt` instead of `var(--font-geist-*)`. A web font only when the
     user asks for it in that project, and then local: font files committed in the repo, loaded
     with `next/font/local` (or `@font-face` to `/fonts/...`).
- **Local first for every asset (fonts, icons, JS/CSS libraries, images):** install from npm or
  commit the files; never a CDN `<link>`/`<script>` or `next/font/google`. A CDN only when the user
  says so for that project; write that decision in the project's docs so later work follows it.
- Then `pnpm install` at the root (create-next-app's own eslint 10 peer warnings are upstream).

## 3. localhost + LAN (PC IP) at the same time

- Everything binds `0.0.0.0`; `scripts/dev-urls.mjs` prints localhost and LAN URLs.
- Frontend API URL at runtime (`templates/frontend/api-url.ts`): empty `NEXT_PUBLIC_API_URL` → same
  host as the page + `NEXT_PUBLIC_API_PORT`. Production sets the full URL.
- `next.config.ts` (`templates/frontend/next.config.ts`): set `FRONTEND_MODE` from the setup answer.
  `export` -> `output: "export"`, `images.unoptimized`; `server` -> normal build with AVIF/WebP
  images. Both: `trailingSlash: true`, `poweredByHeader: false`, `optimizePackageImports`,
  `allowedDevOrigins` = detected LAN IPs (+ `DEV_ALLOWED_ORIGINS`), `agentRules: false`,
  `experimental.agentUpgrade: false`.
- API CORS (`templates/app/cors.php.stub`): `FRONTEND_URL` list + private-network regex behind
  `CORS_ALLOW_PRIVATE_NETWORK=true` (dev only).
- Admin Vite (`templates/admin/vite.config.js`): host `0.0.0.0`, `strictPort`, port `VITE_PORT`,
  `hmr.host` = LAN IP or `VITE_DEV_HOST`, CORS limited to localhost/private IPs.
- Google Sign-In only works on `http://localhost` or HTTPS. Firewall must allow every port in `devServers.apps` (+ Vite ports).

## 4. Two Laravel apps without conflicts

| Setting | app/ (API) | admin/ |
|---|---|---|
| Session | `SESSION_DRIVER=array` (no cookies, Bearer JWT) | own `SESSION_COOKIE=<project>_admin_session` |
| Cache | `CACHE_PREFIX=<p>_app_` | `CACHE_PREFIX=<p>_admin_` |
| Queue | `DB_QUEUE=app` | `DB_QUEUE=admin` |
| Auth | guard `api`, driver `jwt` (skill `laravel-jwt-refresh-auth`) | guard `admin`, provider `admins` |
| Serve | `PHP_CLI_SERVER_WORKERS=4` | same |

A portal app follows the admin column with its own `SESSION_COOKIE`, `CACHE_PREFIX`, `DB_QUEUE` and
guard (`templates/portal/auth.php.stub`). Its base model lives in `packages/core`
(`templates/core/PortalAccount.php.stub`); admin and portal extend it with `HasRoles`
(`templates/portal/PortalAccount.php.stub`); the table migration
(`templates/portal/create_portal_accounts_table.php.stub`) goes to admin. A portal app deletes
its `database/migrations` folder. Self-registered portal accounts
start `pending` and can only log in after an admin activates them.

Prompt-guard hook: copy `templates/root/.claude/settings.json` and `.claude/hooks/prompt-guard.mjs`.

## 5. One Laravel Boost

Boost must live inside a Laravel app, so install it **once in admin/** (`composer require laravel/boost --dev`,
`php artisan boost:install`, choose MCP, skip guideline files). Root `.mcp.json` runs
`php admin/artisan boost:mcp` with `APP_ENV=local`. Never install it in app/: same Laravel version
and same database, so one server covers docs search, schema and Tinker for both.

## 6. Storage: local / S3 / R2

`packages/core`: `templates/core/composer.json.stub` → `packages/core/composer.json` (replace
`{{vendor}}` lower case, `{{Vendor}}`, `{{project}}`), code under `packages/core/src/`
(`Support/StorageConfig.php`, `Services/Uploads.php`, `Models/...`). Each app requires
`"{{vendor}}/core": "^1.0"` with the path repository from section 1.
Copy `templates/core/StorageConfig.php.stub` + `Uploads.php.stub` into `packages/core/src` (replace `{{Vendor}}`).
Both apps: `config/filesystems.php` → `return {{Vendor}}\Core\Support\StorageConfig::filesystems(base_path());`
and require `league/flysystem-aws-s3-v3`.

Put the block from `templates/core/storage.env.example.txt` in every Laravel app's `.env` and
`.env.example`, replacing the skeleton's own `FILESYSTEM_DISK` and `AWS_*` lines (no duplicate keys). **Mock until live:** `FILESYSTEM_DISK=r2` (or `s3`) with an empty key, secret or
bucket uses the local disk instead, so the project runs before R2/S3 exists; filling the values
switches to live with no code change. Tests use `Storage::fake()`.

| ENV | Meaning |
|---|---|
| `FILESYSTEM_DISK` | `local` (default, `SHARED_STORAGE_PATH`) · `s3` (`AWS_*`) · `r2` (`R2_*`, endpoint `https://<account>.r2.cloudflarestorage.com`, region `auto`) |
| `STORAGE_VISIBILITY` | `private` (default): signed, expiring links for everything · `public`: `public/` files get plain permanent links, no token |
| `STORAGE_PUBLIC_URL` | CDN / `storage.domain` base for permanent links |

- Paths always start with `public/` or `private/` (`Uploads::newPath`). `private/` is always signed.
- Changing visibility moves the file to a new random name (`Uploads::moveVisibility`).
- Local links: API `GET /api/v1/files/{path}` (`templates/app/FileController.php.stub`, plain for permanent,
  signature otherwise); admin streams `/files/{path}` behind login. Register the resolver in each
  app's `AppServiceProvider` (`templates/app/AppServiceProvider.uploads.stub`); without it any
  local-disk `Uploads::url()` throws.
- Public R2/S3 domains serve every object: block `/private/*` at the CDN or use a private bucket.
- Re-encode images (GD) before storing to strip EXIF/GPS.

## 6b. Roles, activity log, settings, money

- **Roles/permissions:** follow `laravel-spatie-permission` in every Blade app (admin owns the Spatie
  migration; portals share tables through the morph map and the shared `permission` cache store;
  the API app gets no Spatie). Ask for role names, portal guard names and `SYSTEM_ADMIN_EMAIL`.
- **Activity log:** follow `laravel-staff-activity-log` (own `activity_logs` table, every app
  writes, only the system admin and super_admin read).
- **Site settings:** one key/value table with code defaults in a shared `SettingsService`
  (scoped singleton, one read per request); edited only on admin routes behind `settings.view` /
  `settings.update`, sensitive groups behind their own ability; every save is audited.
- **Money moves** (wallets, balances, payouts): only through one service method that runs inside
  `DB::transaction`, locks the balance row with `lockForUpdate()`, writes a ledger row and the new
  balance together, and keeps amounts as integers in minor units. No controller touches a balance.

## 7. Frontend: static export or server build

Every page and form follows `nextjs-page-standard` (titles/meta with site name + tagline, API forms,
speed rules); put its templates in at setup: `src/lib/site.ts`, `site-provider.tsx`,
`use-page-meta.ts`, `use-api-form.ts`, the root layout metadata, and Laravel `GET /api/v1/site`.
Frontend `.env.example`: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_NAME`, `NEXT_PUBLIC_SITE_TAGLINE`,
`NEXT_PUBLIC_SITE_URL`.

- **`export` (Cloudflare Pages / static host):** no server actions, route handlers or
  `generateStaticParams` for user data; dynamic records use query strings (`/item/?id=…`); pages
  using `useSearchParams` need `<Suspense>`.
- **`server` (Node + PM2):** dynamic routes with `generateMetadata` and `fetch(..., { next: { revalidate } })`;
  root scripts `start:frontend` (`node scripts/run.mjs frontend pnpm --filter <project>-frontend run start`)
  and the PM2 scripts in 7c; set `"mode": "server"` on that app in `devServers.apps`. Behind nginx:
  `proxy_pass http://127.0.0.1:<prodPort>` with `X-Forwarded-*` headers.
- Client data layer: fetch wrapper with JWT + single-flight refresh; client-side auth guard.
- Light/dark and languages: skill `nextjs-static-i18n-theme` (cookie language, no `/en` URLs).
- Several frontends: one workspace package each (`<project>-<key>`), own port key, own
  `NEXT_PUBLIC_API_URL`/`NEXT_PUBLIC_API_PORT` pointing at its API app, own Pages project; add each
  origin to that API's `FRONTEND_URL` list.
- Pages settings (`export`): build command `pnpm install && pnpm build:frontend`, output dir
  `frontend/out`, env `NEXT_PUBLIC_API_URL=https://api.<domain>/api/v1` + the `NEXT_PUBLIC_SITE_*` keys.

## 7c. PM2 (only when the user said yes)

- Copy `templates/root/ecosystem.config.cjs` to the root. It builds the process list from
  `devServers.apps`: `next start` for frontends with `"mode": "server"` on `prodPort ?? port`, and
  `queue:work` / `schedule:work` for Laravel apps with `"queue": true` / `"scheduler": true`.
  Laravel's HTTP side stays on php-fpm/Apache/LiteSpeed, never PM2.
- Root scripts: `"pm2:start": "pm2 start ecosystem.config.cjs --env production"`,
  `"pm2:reload": "pm2 reload ecosystem.config.cjs --env production"`, `"pm2:stop": "pm2 stop ecosystem.config.cjs"`,
  `"pm2:logs": "pm2 logs"`. PM2 is installed on the server (`npm i -g pm2`), not as a dependency;
  give the command, don't run it.
- README "Deploy" section (agentic-setup writes it): per app its host, mode, port, build command,
  `.env` keys to set, then `pnpm build && pnpm pm2:start`, `pm2 save && pm2 startup` once, and
  `pnpm build && pnpm pm2:reload` for each update. Ports in that table come from `devServers.apps`.
- Check: `node -e "console.log(require('./ecosystem.config.cjs').apps.map(a=>a.name+' '+(a.args||'')))"`
  lists exactly the processes the user expects.

## 7b. Root docs that map every app

Root `AGENTS.md` (CLAUDE.md = `@AGENTS.md` + Claude notes) holds: the app table (key, path, tech,
guard, port, owner of migrations), the hard rules (one DB, migrations only in the owner app, shared
code in `packages/core`, permissions flow, pnpm only, never commit, never start servers, check
usage), the allowed commands, and links to `docs/architecture.md` (how the apps connect: which
frontend calls which API, which apps share sessions or caches - none by default - and the env keys
each app needs), `docs/database/schema.md`, `docs/features/*.md`. Each sub-app keeps only pointer
`AGENTS.md`/`CLAUDE.md`. In Single layout the same files exist with a one-row-per-app table.

## 8. .gitignore everywhere

Root, `frontend/`, `app/`, `admin/`, every portal, `packages/core/`, `shared-storage/` (templates `*/gitignore.txt`; a portal and a Single `app/` use the admin one; `core/shared-storage.gitignore.txt` → `shared-storage/.gitignore`).
Ignore `.env` + `.env.*` but keep `!.env.example`; ignore `node_modules`, `vendor`, `.next`, `out`,
`admin/public/build`, `admin/public/hot`, `.claude/settings.local.json`, npm/yarn lockfiles.

## 9. Verify before handing over

```bash
pnpm install                 # no unmet peers
pnpm lint && pnpm build      # frontend export + admin assets
pnpm test                    # PHP tests in admin/, app/ and portals (needs composer install)
php admin/artisan permissions:sync   # if Spatie: second run must report 0 new, 0 removed
pnpm dev:all                 # user runs it; check localhost and http://<PC-IP> for every app
```
Change one port in `package.json > devServers.apps` and confirm the server and printed URL follow it.
Run the tests that ship with the related skills (permissions, JWT refresh rotation and reuse).
API/portal apps without migrations use `templates/testing/TestCase.php.stub` (admin migrations
path + `forgetGuards()` in `withToken()`).
Report what was and was not run, honestly.

Plugin 2.7.x was checked end to end on Laravel 13.49 + spatie/laravel-permission 8.6 +
firebase/php-jwt 7.3 + Next.js 16.5 (both Single and Multi: installs, migrate --seed, permission /
JWT / file / CORS / locale tests, builds, `pnpm dev:all`). `boost:install` (interactive) was not run.
