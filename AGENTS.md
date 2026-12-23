# Maintaining this plugin repo

This repo is a Claude Code plugin (`.claude-plugin/`) with skills in `skills/<name>/SKILL.md`.
These rules are for agents and people editing the repo; installed skills never read this file or
README.md.

## When a skill is added, changed, renamed or removed
1. Edit only `skills/<name>/` (SKILL.md + its templates). Each SKILL.md stays complete on its own:
   never point a skill at README.md or AGENTS.md of this repo.
2. Keep the header short: `name`, `description` (when to use it, about 60-150 chars),
   `disable-model-invocation: true` for manual skills. The first `# Heading` is the human title.
3. New or changed skill: add or update its row in `skills/entry-skill/SKILL.md` (skill map).
4. Bump the version in BOTH `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`
   (same number; the owner picks it if they named one). Update the skill count in
   `marketplace.json` > plugins[0].description and the plugin description if a skill was added.
5. Run `node scripts/update-readme.mjs`: it rewrites the README skills table and version from the
   skill headers. Then update the hand-written README sections that describe the changed behaviour
   (Install, "security-check in short", "Next.js: static export or server", Checked with), replacing
   old facts instead of adding a second copy.
6. `node scripts/update-readme.mjs --check` must pass before a commit.
7. Test templates in a fresh project when code changed, and say in the commit what was run.

## Never
- Rename the plugin (`asifulmamun-laravel-next-setup-monorep-single-db`) or the marketplace: an
  installed copy would not update, a second copy would install instead.
- Put secrets, real hosts or customer data into templates.

Commit message format: `<type>: <title>` then `- Target`, `- Done`, `- Stuck`, `- Tests` lines.
