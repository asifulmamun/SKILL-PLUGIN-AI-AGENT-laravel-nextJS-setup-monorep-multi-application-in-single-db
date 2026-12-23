# asifulmamun-laravel-next-setup-monorep-single-db

Repository: https://github.com/asifulmamun/SKILL-PLUGIN-AI-AGENT-laravel-nextJS-setup-monorep-multi-application-in-single-db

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

| Skill | Runs |
|---|---|
| `entry-skill` | auto: skill map and rules |
| `agentic-setup` | manual (`/asifulmamun-laravel-next-setup-monorep-single-db:agentic-setup`): AGENTS.md, CLAUDE.md, docs, tasks, logs |
| `project-refine` | manual: slim docs after setup |
| `task-log-manage` | auto: tasks and logs |
| `laravel-split-monorepo` | manual: layout, root scripts, ports, storage, frontend mode (static export or server), PM2 |
| `laravel-spatie-permission` | auto: roles and permissions |
| `laravel-jwt-refresh-auth` | auto: API JWT + refresh tokens + frontend client |
| `laravel-staff-activity-log` | auto: staff audit log |
| `nextjs-static-i18n-theme` | auto: cookie i18n, light/dark theme |
| `nextjs-page-standard` | auto: every Next.js page/form: static export or server mode, title + meta (site name + tagline default, dynamic per page), API forms, speed rules; agentic-setup turns it into a project skill `frontend-pages` |
| `security-check` | manual (`/asifulmamun-laravel-next-setup-monorep-single-db:security-check`): asks project/hosting/rate-limit setup first (rate limit off unless you choose on; clear message when a limit is hit), then reports; `fix` to apply standard fixes, `commit` to commit them |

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

## Checked with

Laravel 13.49, spatie/laravel-permission 8.6, firebase/php-jwt 7.3, Next.js 16.5 (2.9.2 page templates: static export and server builds, eslint, tsc), pnpm 10, PHP 8.3
(Single and Multi layouts, from scratch: installs, migrations, tests, builds, `pnpm dev:all`).

Assets are local first: system fonts by default, web fonts and libraries as local files or npm packages. A CDN (Google Fonts included) only when you ask for it in that project.
