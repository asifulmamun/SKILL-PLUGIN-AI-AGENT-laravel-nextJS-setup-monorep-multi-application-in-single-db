---
name: project-refine
description: Refine an already set-up project for low token use - remove md text that repeats a skill, point docs to skills and skills to docs, slim AGENTS.md/CLAUDE.md, sort skills, then report. Run manually after setup or when docs grow.
disable-model-invocation: true
---

# Project refine: one place for each rule, fewer tokens

Run with `/project-refine`, or from the end of `agentic-setup` when the user says yes. Works on new
projects right after setup and on old ones.
Hard rules: never delete task or log entries, never delete user-written facts, never commit.
Show the plan (file → what moves or shrinks) and get the user's yes before writing.

## Questions first (must)
Before changing anything, collect every open question (which copy to keep, a section to move, a skill
to delete, anything the files do not answer). Ask them all in ONE message, wait for
the answers, then start. No answer = do not guess on deletes or moves; skip that item and say so.

## The rule it enforces
- **How to do something** (steps, conventions, do/don't) lives in ONE skill.
- **What exists** (architecture, schema, endpoints, design tokens, env keys) lives in ONE doc.
- Docs link to skills for procedures; skills link to docs for reference. Never the same text twice.
- `AGENTS.md` and `CLAUDE.md` load on every prompt: only summary, hard rules, key commands, the
  `## Skills` table and links. Everything else moves to docs or skills.

## Which copy to keep when the same thing is in an md file AND a skill
1. Keep the copy that is more correct and complete (matches the real code, has every step);
   merge any missing line from the other copy into it first.
2. If both are equal, keep it where it costs least: procedures in the skill (its body loads only
   when used), reference in docs (read only when linked). Never keep it in AGENTS.md/CLAUDE.md.
3. Replace the other copy with one pointer line. Result: each rule exists once, and AGENTS.md's
   `## Skills` table says where every skill is (`.claude/skills/<name>/SKILL.md`).

## Steps
1. **Inventory:** list `AGENTS.md`, `CLAUDE.md`, `README.md`, every file in `docs/index.md` and
   under `docs/`, every `.claude/skills/*/SKILL.md`. Note each file's size (bytes ≈ tokens × 4).
2. **Find repeats:** for each section of each doc, check whether a skill already says it (same
   steps, same rules, same command list). Also check skills that copy a doc's reference content.
3. **Plan, then ask:** a table of file, section, action (replace with pointer / move to skill /
   move to doc / keep), bytes saved. Wait for the user's yes.
4. **Apply:**
   - Repeated procedure in a doc → one line: `Steps: see .claude/skills/<name>/SKILL.md`.
   - Procedure only in a doc and used often → move it into the matching skill (create the skill
     if none fits), leave the pointer line.
   - Reference copied into a skill → replace with `Reference: docs/<file>.md`.
   - Long parts of AGENTS.md/CLAUDE.md → move to the right doc or skill, keep one link.
   - Task/log rules anywhere but `task-log-manage` → pointer line (see that skill).
   - README is for humans: keep its content; only fix links and the "AI / Agent docs" section.
5. **Skills:** run the `entry-skill` steps (buckets, frontmatter, short descriptions, the
   `## Skills` table in AGENTS.md, `docs/skills-map.md`).
6. **Check:** every link and path in AGENTS.md, docs and skills exists; `docs/index.md` lists every
   doc; no skill or doc is orphaned; each skill's frontmatter has `name` and `description`.
7. **Report:** bytes before/after for the files that load every prompt (AGENTS.md, CLAUDE.md,
   skill descriptions) and for docs in total; list what moved where; add a log entry via
   `task-log-manage`; print a commit message (do not commit).

Re-run any time; a second run on a clean project should find nothing to change.
