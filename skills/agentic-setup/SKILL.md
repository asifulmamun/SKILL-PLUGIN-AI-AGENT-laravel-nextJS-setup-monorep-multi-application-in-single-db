---
name: agentic-setup
description: "Set up a new or existing repo for AI-assisted work: AGENTS.md (with a skills table any agent can read), CLAUDE.md, docs, skills, tasks and logs. Project start only."
disable-model-invocation: true
---

# Agentic project setup

Analyze this repository, then create documentation, skills, and task/log tracking so any future AI session can work safely and consistently. Work in phases and report after each phase.

## Idempotency (existing projects)
- First inventory what already exists: AGENTS.md, CLAUDE.md, README.md, docs/, .claude/skills/, docs/tasks/, docs/log/, .mcp.json.
- Create only what is missing. For files that exist, fill gaps and fix outdated facts; never delete or rewrite user-written content wholesale.
- Existing AGENTS.md without a `## Skills` section, or without the "Docs, tasks and logs" pointer:
  add them (Phase 3). Existing task/log files: keep and reuse them (see `task-log-manage`).
- Show the inventory and a plan (create / update / move) before writing any file.
- README.md is always in scope: create if missing, reorganize + fill gaps if incomplete, minimal link section if complete (see Phase 3).

## Hard rules (whole session)
1. NEVER run `git commit` or `git push`. Only print a commit message (format in Phase 7).
2. NEVER start dev servers or background processes (`php artisan serve`, `npm run dev`, watchers, queues). The user runs them. Ask for dev URLs/ports when needed.
3. NEVER install packages (composer/npm/pip/etc.). Give the exact command; the user runs it.
4. Allowed: tests, linters, type checks, cache-clear commands (e.g. `php artisan optimize:clear`).
5. Do NOT change application logic, UI, or styling. Record bugs and risks as tasks; do not fix them.
6. All agentic config (AGENTS.md, CLAUDE.md, .claude/, docs/, .mcp.json) lives at the REPOSITORY ROOT only. Merge nested copies (e.g. inside `backend/`) into the root versions and remove the nested ones; report what moved.
7. Ground everything in real code. Never invent commands, routes, tokens, or conventions; cite file paths.
8. Assets are local first: fonts, icons, JS/CSS libraries from npm or committed files. No CDN
   (Google Fonts included) unless the user says so for this project; record that answer in AGENTS.md.

## Questions first
After the inventory, ask every question the code cannot answer (stack choices, role names, ports,
storage provider, what to keep or merge) in ONE message and wait for the answers before writing.
For a Next.js frontend always include: static export (Cloudflare Pages / static host) or server
build (Node), PM2 yes/no (and production ports), site name + tagline, production domains. An
existing project: read the answer from `next.config.ts` / `ecosystem.config.cjs` first and only
confirm it.

## Laravel + Next.js projects: one connected flow with this plugin's skills
When the repo is (or will be) Laravel apps and/or Next.js frontends, this skill drives the whole
setup and calls the plugin's other skills in this order. Put their questions in the same ONE
message (layout Single / Split / Multi, app keys and ports, role names and `SYSTEM_ADMIN_EMAIL`,
storage provider, languages, any CDN wanted).
1. `laravel-split-monorepo`: structure, root scripts, ports, storage (new project or structural
   change only). Manual skills run as `/asifulmamun-laravel-next-setup-monorep-single-db:<name>`.
2. Feature skills the answers call for: `laravel-spatie-permission` (every Blade app),
   `laravel-jwt-refresh-auth` (API + frontend client), `laravel-staff-activity-log`,
   `nextjs-static-i18n-theme`, `nextjs-page-standard` (every Next.js frontend: mode, titles, forms).
   PM2 when chosen: `laravel-split-monorepo` section 7c.
3. This skill's phases below (docs, AGENTS.md with the app table and skills table, design system).
4. `task-log-manage` for Phase 5, then `entry-skill` steps to record which skills load here.
5. Offer `project-refine` (see the end of this skill).
Each skill's own rules (never commit, never start servers, ask before installs) still apply.

### Design system questions (ask in the same message)
- **UI already exists:** extract tokens from code (Phase 2) and ask only about gaps or conflicts.
- **New UI, or an app with no styling yet,** ask per app (in a monorepo: frontend, admin, each
  portal; ask whether they share one design system or each has its own):
  1. Colors: primary, secondary, optional accent (hex), neutral/gray scale, success/warning/danger
     (offer defaults if the user has none).
  2. Theme: light only, dark only, or both (default light for admin panels).
  3. Font(s) and base size; any script support needed (e.g. Bengali + Latin). Default: system font
     stack; a web font only as local files; Google/CDN fonts only if the user asks for this project.
  4. Radius and shadow style (sharp / soft / rounded).
  5. Layouts: full-width or centered container (max width), sidebar app shell, auth pages
     (centered card), public pages; which pages use which.
  6. Breakpoints and mobile-first or not; icon set; component library or own components.
- **Sources and who wins** (highest first): the user's answers → another design skill or plugin
  in use (brand kit, UI library, designer skill) → existing `docs/design-system.md` → tokens in the
  code → this skill's defaults. Combine them: take each token from the highest source that has it.
  When two sources disagree on the same token, list the conflict in the questions and use the
  user's pick. Note in the doc which source each group came from.
- **`docs/design-system.md` exists:** keep it, fill the gaps, mark changes; never rewrite it whole.
- **No design doc:** create it with this architecture:
  1. Tokens: colors (primary, secondary, accent, neutral, states, light/dark), typography, spacing,
     radius, shadow, breakpoints, z-index.
  2. Implementation: where tokens live (CSS variables, Tailwind `@theme`), dark-mode switch.
  3. Layouts: each layout (full-width, container, sidebar shell, auth, public) and its pages.
  4. Components: shared components with path, props/variants, do/don't.
  5. Per-app overrides (monorepo): only what differs from the shared tokens.
  6. Sources: which skill, doc or answer each part came from.
- Point the project `design-system` skill to this doc; it must not repeat the tokens.

## Phase 1 - Project analysis
Read manifests, configs, routes, models, components, styles, tests, CI, env examples. Detect stack, versions, layout, package manager, run/test/build commands, auth, data flow between apps.
Write `docs/project-analysis.md`: stack summary, architecture overview, strengths, problems, tech debt, missing tests, and a **Security risks** section (secrets in repo, missing auth/validation, CORS, mass assignment, SQL injection, XSS, debug mode, exposed endpoints) with severity and file reference.

## Phase 2 - Documentation (`docs/`)
- `docs/index.md` - map of all docs, one line each.
- `docs/architecture.md` - components, directories, request/data flow, environments.
- `docs/backend-api.md` - endpoints (method, path, auth, request, response), controllers/services, conventions. Skip if no backend.
- `docs/design-system.md` - from the user's answers (new UI) or EXTRACTED from existing UI code: color tokens, typography, spacing, radius, shadows, breakpoints, layout patterns, reusable components with props/variants and paths, icons, dark mode. For existing UI, a copy of what exists, not a new design.
- Other focused docs if needed (database.md, deployment.md).

## Phase 3 - Root agent files
- `AGENTS.md`: short HEAD INDEX (under ~150 lines): project summary, stack, hard rules, key commands (test/lint/cache-clear), links to docs/*, .claude/skills/*, docs/tasks/index.md, docs/log/index.md.
- `AGENTS.md` MUST contain these two sections (add them to an existing AGENTS.md if missing):
  - `## Skills`: one line per project skill: name, when to use it, path `.claude/skills/<name>/SKILL.md`.
    Add this sentence: "Agents that do not load skills automatically (Codex, Cursor, Gemini,
    Copilot and others): open the matching SKILL.md and follow it before starting that kind of task."
  - `## Docs, tasks and logs`: "Docs map: docs/index.md. Tasks and logs: follow
    .claude/skills/task-log-manage/SKILL.md (it checks for existing files first)." Do not repeat
    the task/log rules anywhere else.
- `CLAUDE.md`: `@AGENTS.md` import plus Claude-specific notes only. No duplication.
- `README.md` (always handled, every run):
  - **Missing:** write a new one from real code: title + one-line summary, tech stack (with versions), project structure, prerequisites, install/setup, env setup (`.env.example` keys, no secrets), run/test/lint/build commands (user runs servers), API/usage overview, deployment notes, contributing, license (only if a LICENSE file exists), and an "AI / Agent docs" section.
  - **Exists but thin/disorganized (missing install, run, env, structure, usage, or tests details):** keep all existing user-written content and facts; reorganize into the standard section order above (move, don't delete), fill gaps from the codebase, and fix outdated facts (wrong commands, versions, paths). Show a short before/after section plan first.
  - **Exists and complete:** only add or update the "AI / Agent docs" section linking AGENTS.md and docs/index.md.
  - **Ports and deploy (Laravel/Next.js projects, every case):** a "Ports" table generated from
    `package.json > devServers.apps` (app key, folder, dev port, production port, Vite port) and a
    "Deploy" section per app: host type, frontend mode (static export / server), build command,
    `.env` keys to fill, and, when PM2 was chosen, `npm i -g pm2`, `pnpm build && pnpm pm2:start`,
    `pm2 save && pm2 startup` once, `pnpm build && pnpm pm2:reload` per update, `pnpm pm2:logs`
    (details in `laravel-split-monorepo` 7c). Static export: the Cloudflare Pages settings instead.
    Update this section whenever ports or hosting change.
  - Never invent badges, URLs, screenshots, or commands; cite real files. For non-code repos (notes, PDFs, coursework), describe the actual folder layout and contents instead of a stack.

## Phase 4 - Skills (`.claude/skills/<name>/SKILL.md`)
Each skill: frontmatter (`name`, `description` saying WHEN to use it), then concise steps, conventions, file paths, do/don't lists from real code. Create:
- `project-safety` - hard rules and a pre-change checklist.
- `backend-api` - add/modify endpoints following existing patterns (routing, validation, controllers/services, resources, auth, tests).
- `frontend` - page/component/data-fetching/state/styling conventions.
- `design-system` - build UI using only existing tokens/components; points to docs/design-system.md.
- One skill per major domain feature found (models, routes, rules).
- `run-local` - user starts servers; ask for URLs/ports; env setup steps.
- `testing` - run tests/lint/type checks, where tests live, house style for new tests.
- `task-log-manage` - the ONLY copy of the Phase 5 rules, starting with "check what already exists":
  reuse existing task/log files and formats; replace task/log rules written in AGENTS.md, CLAUDE.md,
  README or docs with one pointer line (show the user first); never delete entries.
- `commit` - produce commit message only, never commit.
- `frontend-pages` - for every Next.js frontend, from the mode asked at setup: copy
  `nextjs-page-standard/templates/project-skill.export.md` (static export: query-string records,
  client titles) or `project-skill.server.md` (server: dynamic paths, `generateMetadata`, PM2) to
  `.claude/skills/frontend-pages/SKILL.md`, fill project name, folder, host and port, and add it to
  the AGENTS.md skills table. Several frontends: one per frontend (`frontend-pages-<key>`).

## Phase 5 - Tasks and logs
- First run the `task-log-manage` check: if task/log files already exist, keep their scheme and
  only add what is missing; do not create a second set.
- `docs/tasks/index.md` - table: ID, title, status (todo/doing/done), priority, link. Each task in `docs/tasks/T-XXX-slug.md` (goal, context, steps, acceptance criteria, related files).
- `docs/log/index.md` - table of logs; each in `docs/log/YYYY-MM-DD-slug.md` (what was done, files changed, result, open issues).
- Archive rule: over 20 done entries, move the oldest to `docs/tasks/archive/` (or `docs/log/archive/`) and link the archive index.
- Create follow-up tasks from every Phase 1 problem and security risk.
- Log this setup session as a log entry.

## Phase 6 - Tooling
- Recommend a stack-fitting MCP/dev-assistant package with its install command (do not install). Create root `.mcp.json` only for installed or user-confirmed tools.
- Add `.claude/settings.local.json` to `.gitignore`.

## Phase 7 - Finish
- Run allowed checks (tests/lint); report results honestly.
- Report README outcome: created / reorganized / section-added, and what content was moved or filled.
- **Ask, then refine:** end setup by asking: "Run project-refine now? It removes text repeated
  between md files and skills and sorts which skills load on every prompt." On yes, read the
  `project-refine` skill and follow it in this same session, including its questions-first step
  (ask its questions, wait for answers, then apply). On no, say it can be run later with
  `/project-refine`.
- Summary: files created/moved/changed, open questions, commands the user must run.
- Commit message (do not commit):

```
<type>: <short title>     (feat|fix|docs|chore|refactor|test)

- Target: <what this change aims for>
- Done: <list of what was done>
- Stuck: <incomplete/blocked and why, or "none">
- Tests: <what was run and the result>
```

## Stack notes
**Laravel:** read routes/api.php, routes/web.php, app/Http/Controllers, app/Http/Requests, app/Models, app/Http/Resources, config/, database/migrations, tests/. Allowed: `php artisan test`, `route:list`, `optimize:clear`, `config:clear`, `cache:clear`. No `serve`, `queue:work`, `migrate:fresh` or DB-changing commands without asking. Recommend Laravel Boost (`composer require laravel/boost --dev`, then `php artisan boost:install`); after install, root `.mcp.json` entry running `php artisan boost:mcp` from the backend folder with `APP_ENV=local` in env. If the app stores files: `.env.example` must have the storage block (`FILESYSTEM_DISK` local | s3 | r2, `AWS_*`, `R2_*`); until real keys exist the local disk acts as the mock, and filled keys switch to live (see `laravel-split-monorepo`). Check APP_DEBUG, $fillable/$guarded, FormRequest validation, Sanctum/auth middleware, CORS, raw queries.

**Next.js / React:** read package.json, next.config.*, app/ or pages/, components/, lib/, Tailwind/CSS config, globals.css, theme files. Design tokens from tailwind.config.* / CSS variables; list real components with paths. Allowed: `npm run lint`, `npx tsc --noEmit`, `npm test` if present. No `npm run dev`/`build` unless asked. Document how the frontend calls the API (base URL env var, fetch wrapper, auth token).

**Monorepo:** document each app inside the same root docs; one root AGENTS.md/CLAUDE.md/.claude.

**Other stacks:** same structure, mapped to equivalents.