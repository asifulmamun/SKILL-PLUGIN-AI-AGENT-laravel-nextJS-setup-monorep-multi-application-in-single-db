---
name: entry-skill
description: "Skill map and rules: project start, new or duplicate skills."
---

# Entry skill: decide which skills load in this project

Auto skill with a tiny header (≈60 chars per prompt); the body loads only when the description
matches, or with `/entry-skill`. It also installs the per-prompt hook below.

## Skills in this plugin and how they connect
| Skill | Mode | Use / connects to |
|---|---|---|
| `entry-skill` | auto | this map; sorts all skills; installs the prompt hook |
| `agentic-setup` | manual `/agentic-setup` | new project setup → asks, then offers `project-refine` |
| `project-refine` | manual `/project-refine` | removes md/skill duplicates → runs this skill's steps |
| `task-log-manage` | auto | tasks, logs, md files (single source of those rules) |
| `laravel-split-monorepo` | manual | monorepo layout, ports, env, storage, frontend mode, PM2 → points to the 5 below |
| `laravel-spatie-permission` | auto | roles/permissions, new admin feature |
| `laravel-jwt-refresh-auth` | auto | API login, tokens, frontend client |
| `laravel-staff-activity-log` | auto | staff/system activity log (uses Gate from spatie skill) |
| `nextjs-static-i18n-theme` | auto | languages, theme, X-Locale |
| `nextjs-page-standard` | auto | every Next.js page/form: static export or server mode, title + meta (site name + tagline default, dynamic per page), API forms, speed rules |
| `security-check` | manual `/security-check` | security audit; report only, fixes only with `fix` (uses the spatie, jwt and activity-log skills as references) |

Order for a new project: `/agentic-setup` (it calls `laravel-split-monorepo` and the feature skills for a
Laravel + Next.js project) → (yes) `project-refine` → this skill's steps.
Existing project: `/project-refine`. Project skills and global skills are added to the same map
in `docs/skills-map.md` with their paths.

## This plugin's own files
Never open this plugin's `README.md`, `AGENTS.md`, `CLAUDE.md` or `scripts/` while working in a
project: they are marketplace/maintainer info only and every rule is already in the skills.
(The project's own README/AGENTS.md are different: read those as the steps say.)

## Questions first (must)
Before changing anything, collect every open question (unclear bucket, a project skill to delete,
which plugin to enable, anything the files do not answer). Ask them all in ONE message, wait for
the answers, then start. No answer = do not guess on deletes or moves; skip that item and say so.

## What runs on every prompt (and what cannot)
- A skill cannot run on every prompt for free, and it cannot hide other skills' headers at prompt
  time: Claude Code sends the headers before any skill runs. So this skill runs ONCE (or when
  skills change) and sets the frontmatter; from then on every prompt automatically carries only
  the headers of the always/on-demand skills.
- **Per-prompt hook** (`templates/prompt-guard.mjs` → `.claude/hooks/`, merge
  `templates/settings.hooks.json` into `.claude/settings.json`, replacing any older usage-guard or
  open-questions hook). One process, at most two short lines per prompt:
  - **Usage:** stay inside the included limit (plan, Duet, or the agent's own cap). If the next step
    would need extra (paid) usage or the limit is near: stop at a clean point and ask. Only a prompt
    that explicitly allows it ("extra usage ok", "allow extra usage", "এক্সট্রা ইউজ করো") may go past
    the limit, and only for that prompt; the next prompt is limit-only again.
  - **Questions:** one line only when `docs/open-questions.md` has `- [ ]` items, otherwise nothing.
- Any skill that has a question it cannot ask right now writes it to `docs/open-questions.md` as
  `- [ ] question (skill, date)`; when answered, tick it and record the answer where it belongs.

## How loading works (why this saves tokens)
- Every model-invocable skill's `name` + `description` (the "header") is sent on EVERY prompt.
  The body loads only when the skill is used.
- `disable-model-invocation: true` removes the header from every prompt; the skill then runs only
  when the user types `/<name>`. Use it for setup-only skills.
- A plugin can be turned on per project in `.claude/settings.json` → `"enabledPlugins"`, so a
  plugin's skills are only listed where they are needed.
- Short descriptions (≈ 150-200 chars) cost less on every prompt than long ones.

## Steps
1. List the skills this session sees: global (`~/.claude/skills`), plugins, and project
   (`.claude/skills`). Read only each header, not the bodies.
2. Read the root `AGENTS.md`/`README` to learn the project's stack.
3. Put each skill in one bucket:

| Bucket | Meaning | How to set it |
|---|---|---|
| **always** | needed in most prompts (project safety, the main domain rules) | keep model-invocable, short description |
| **on-demand** | needed for some tasks (permissions, auth, i18n, migrations, testing, commit) | keep model-invocable, description says WHEN |
| **setup-only** | project start or structural change only (`laravel-split-monorepo`, `agentic-setup`, `project-refine`) | `disable-model-invocation: true`; run with `/name` |
| **manual tool** | runs only when the user calls it (`security-check`) | `disable-model-invocation: true`; never bucket it as always/on-demand |
| **off** | not this project's stack | project skill: delete it; plugin: leave it out of `enabledPlugins`; global skill: say so in the map (it cannot be hidden per project) |

4. Project skills (`.claude/skills/*`): apply the bucket in their frontmatter and shorten long
   descriptions. Never edit global or plugin skill files from inside a project.
5. Write `docs/skills-map.md`: skill, source (global / plugin / project), full folder path
   (e.g. `~/.claude/skills/x/`, plugin `asifulmamun-laravel-next-setup-monorep-single-db`, `.claude/skills/x/`),
   bucket (auto = header loads / manual = `/name` only / off), when to use.
   In the root `AGENTS.md` keep a compact `## Skills` table of the PROJECT skills only (name, when,
   path `.claude/skills/<name>/SKILL.md`), one short line each, plus `Skills map:
   docs/skills-map.md`. Other agents (Codex, Cursor, Gemini, Copilot) only read AGENTS.md, so this
   table is how they find the skills. Keep it short: AGENTS.md loads on every prompt.
5b. **Duplicates global vs project:** when a project skill and a global/plugin skill cover the same
   job (same name or same steps), list each pair in the questions: keep global, keep project, or
   merge (project file keeps only what is project-specific and points to the global one). Apply
   the answer, and write the choice in the map so later runs do not ask again.
5c. **md text that a skill now owns:** if AGENTS.md, CLAUDE.md or docs still spell out what a
   skill does (e.g. the task/log index rules now in `task-log-manage`), remove it and leave one
   line saying which skill to follow and where it is. Show the text before removing it.
5d. **Working rules for regular prompts:** write this short block under `## Skills` in the root
   AGENTS.md (it is read on every prompt, so the rules apply without loading this skill):
   ```
   Skill rules: check docs/skills-map.md before a task and follow the listed skill.
   Tasks/logs/md files: follow task-log-manage. Open questions: docs/open-questions.md.
   A project-specific procedure repeated 2+ times: ask "Make it a project skill?"; on yes create
   .claude/skills/<name>/SKILL.md (short description), add it to the map and this table.
   Never copy a global skill into the project; point to it instead.
   Usage: included limit only; extra (paid) usage only when the prompt explicitly allows it.
   ```
6. Copy this skill into the project (`.claude/skills/entry-skill/`) and fill the section below,
   so later runs start from the last decision.
7. Report the buckets in a short table and what changed. Ask before deleting any project skill.

## This project (filled in by step 6)
_Empty in the global copy._
