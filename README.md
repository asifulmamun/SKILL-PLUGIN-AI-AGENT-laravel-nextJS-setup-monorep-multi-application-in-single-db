# asifulmamun-laravel-next-setup-monorep-single-db

Repository: https://github.com/asifulmamun/SKILL-PLUGIN-AI-AGENT-laravel-nextJS-setup-monorep-multi-application-in-single-db
<!-- version:start -->
Version: **2.9.2**
<!-- version:end -->

> This README is for people. The skills never read it: each one is complete in
> `skills/<name>/SKILL.md`, so this file can change without changing what Claude does.

Claude Code plugin with skills to start and grow a pnpm monorepo of Laravel apps and Next.js
frontends (static export or server build, optional PM2) on one database: Single layout (one Laravel app + one frontend) or Split/Multi (admin,
API, portals, several frontends). It covers root scripts and ports, localhost + LAN dev, local/S3/R2
storage with a mock fallback, Spatie roles and permissions, JWT with rotating refresh tokens, a
staff-only activity log, cookie i18n with a no-flash theme, agent docs, tasks and logs, and a manual
security check (report first, fix on request).

## Install

Requires [Claude Code](https://docs.claude.com/en/docs/claude-code). Run these inside Claude Code.

### From GitHub (recommended)

```
/plugin marketplace add asifulmamun/SKILL-PLUGIN-AI-AGENT-laravel-nextJS-setup-monorep-multi-application-in-single-db
/plugin install asifulmamun-laravel-next-setup-monorep-single-db@asifulmamun-laravel-next-setup-marketplace
```

Restart Claude Code after installing. To get a newer version later:

```
/plugin marketplace update asifulmamun-laravel-next-setup-marketplace
/plugin update asifulmamun-laravel-next-setup-monorep-single-db@asifulmamun-laravel-next-setup-marketplace
```

### From a zip or a local clone

Download the zip (Code > Download ZIP) or `git clone` this repo, then point Claude Code at the
folder that holds `.claude-plugin/`:

```
/plugin marketplace add /path/to/SKILL-PLUGIN-AI-AGENT-laravel-nextJS-setup-monorep-multi-application-in-single-db
/plugin install asifulmamun-laravel-next-setup-monorep-single-db@asifulmamun-laravel-next-setup-marketplace
```

To update, replace the folder contents (or `git pull`) and run the two update commands above.

The plugin name must stay `asifulmamun-laravel-next-setup-monorep-single-db`; another name installs a
second copy. Manual skills run as `/asifulmamun-laravel-next-setup-monorep-single-db:<skill>`;
auto skills load by themselves when a prompt matches their description.

## Skills

<!-- skills:start -->
11 skills, version 2.9.2. Generated from each skill's header by `node scripts/update-readme.mjs`.

| Skill | Runs | What it is | Use it for |
|---|---|---|---|
| `entry-skill` | auto (loads when a prompt matches) | Entry skill: decide which skills load in this project | Skill map and rules: project start, new or duplicate skills. |
| `laravel-jwt-refresh-auth` | auto (loads when a prompt matches) | Laravel API JWT with rotating refresh tokens | Laravel API JWT login, rotating refresh tokens, frontend client. |
| `laravel-spatie-permission` | auto (loads when a prompt matches) | Laravel + Spatie: config-driven roles and permissions | Laravel Spatie roles/permissions on admin guard; new admin feature. |
| `laravel-staff-activity-log` | auto (loads when a prompt matches) | Staff-only activity log (own table) | Laravel activity_logs: staff/system audit, super admin only. |
| `nextjs-page-standard` | auto (loads when a prompt matches) | Next.js page standard (every page, every form) | Next.js: rules for every new page/form: title+meta, API forms, speed. |
| `nextjs-static-i18n-theme` | auto (loads when a prompt matches) | Cookie i18n + no-flash theme for a Next.js static export | Next.js static export: cookie i18n, light/dark theme, X-Locale. |
| `task-log-manage` | auto (loads when a prompt matches) | Tasks and logs (single source of the rules) | Tasks, logs, md files: when starting or finishing work. |
| `agentic-setup` | manual: `/asifulmamun-laravel-next-setup-monorep-single-db:agentic-setup` | Agentic project setup | Set up a new or existing repo for AI-assisted work: AGENTS.md (with a skills table any agent can read), CLAUDE.md, docs, skills, tasks and logs. Project start only. |
| `laravel-split-monorepo` | manual: `/asifulmamun-laravel-next-setup-monorep-single-db:laravel-split-monorepo` | Laravel split monorepo (1..N Laravel apps + 1..N Next.js frontends, one database) | Set up or restructure a pnpm monorepo of 1..N Laravel apps and Next.js frontends (static export or server) on one database (ports, LAN, env, storage, PM2, docs). Project start or new app only. |
| `project-refine` | manual: `/asifulmamun-laravel-next-setup-monorep-single-db:project-refine` | Project refine: one place for each rule, fewer tokens | Refine an already set-up project for low token use - remove md text that repeats a skill, point docs to skills and skills to docs, slim AGENTS.md/CLAUDE.md, sort skills, then report. Run manually after setup or when docs grow. |
| `security-check` | manual: `/asifulmamun-laravel-next-setup-monorep-single-db:security-check` | Security check (manual only) | Manual security audit of a Laravel (+ Next.js) repo: report only; fixes only with `fix`. |
<!-- skills:end -->

## security-check in short

Runs only when you call it. It first asks: new or existing project, live or not, hosting (cPanel
Apache/LiteSpeed, cPanel NGINX reverse proxy, VPS nginx + php-fpm, load balancer, Cloudflare), rate
limit on or off (off when you don't choose), and where it may change `.env`/`.env.example`. Then:

```
/asifulmamun-laravel-next-setup-monorep-single-db:security-check              # report only, changes nothing
/asifulmamun-laravel-next-setup-monorep-single-db:security-check fix          # report + standard fixes
/asifulmamun-laravel-next-setup-monorep-single-db:security-check fix S-01,S-03
/asifulmamun-laravel-next-setup-monorep-single-db:security-check fix commit   # also commit after green tests
```

It covers rate limiting and trusted proxies (with a `cloudflare` keyword), auth/OTP, Spatie
permissions and IDOR, CSRF and state-changing GET links, mass assignment, SQL injection, XSS,
uploads, payment webhooks, money/stock race conditions, headers/CSP, secrets and debug mode,
`composer audit`/`npm audit`. Templates for limits, a clear "too many requests" message (forms,
429 page, JSON) and security headers are in `skills/security-check/templates/`.

## Next.js: static export or server

Setup asks which one each frontend is, then writes a project skill (`.claude/skills/frontend-pages/`)
for that mode:
- **Static export** (Cloudflare Pages, any static host): records by query string
  (`/products/view/?id=42`; `/products/42/` does not work without a server), titles from the API
  set in the browser, default `Site name | Tagline` always in the HTML.
- **Server** (`next start`, PM2): clean dynamic paths and `generateMetadata` for SEO; ports and
  processes from `package.json > devServers.apps` via `ecosystem.config.cjs`.

## Maintaining (adding or changing skills)

Rules are in `AGENTS.md`. In short: edit `skills/<name>/`, add it to the entry-skill map, bump the
version in `.claude-plugin/plugin.json` and `marketplace.json`, then run
`node scripts/update-readme.mjs` (rebuilds the skills table above) and update the sections that
describe the changed behaviour. `node scripts/update-readme.mjs --check` fails when README is behind.

## Checked with

Laravel 13.49, spatie/laravel-permission 8.6, firebase/php-jwt 7.3, Next.js 16.5 (2.9.2 page templates: static export and server builds, eslint, tsc), pnpm 10, PHP 8.3
(Single and Multi layouts, from scratch: installs, migrations, tests, builds, `pnpm dev:all`).

Assets are local first: system fonts by default, web fonts and libraries as local files or npm packages. A CDN (Google Fonts included) only when you ask for it in that project.
