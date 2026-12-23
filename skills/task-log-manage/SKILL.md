---
name: task-log-manage
description: "Tasks, logs, md files: when starting or finishing work."
---

# Tasks and logs (single source of the rules)

This skill is the only place the task/log rules are written. AGENTS.md and docs only point here.

## 1. First check what already exists (every time)
- Look for `docs/tasks/index.md`, `docs/log/index.md`, `docs/tasks/T-*.md`, `docs/log/*.md`,
  and any other task/log/changelog files (`TODO.md`, `CHANGELOG.md`, `notes/`, `tasks/`).
- **Files exist:** use them. Keep their ID scheme, columns and folder; never start a parallel set.
- **Rules about HOW to manage tasks/logs are written somewhere else** (in AGENTS.md, CLAUDE.md,
  README or a docs page): replace that text with one line, `Tasks and logs: see
  .claude/skills/task-log-manage/SKILL.md`, so the rules live in one place. Show the user the text
  you will remove first. Never delete task or log ENTRIES, only duplicated rule text.
- **Nothing exists:** create the structure below.

## 2. Structure
- Tasks: `docs/tasks/T-XXX-slug.md` (goal, context, steps, acceptance criteria, related files) and
  one row in `docs/tasks/index.md` (ID, title, status todo/doing/done, priority, link).
- Logs: `docs/log/YYYY-MM-DD-slug.md` (what was done, files changed, result, open issues) and one
  row in `docs/log/index.md` (date, title, link).
- IDs: next free number after the highest existing `T-XXX`, also counting `archive/`.

## 3. When
- Starting work on a task: set it to `doing`.
- Finishing a piece of work: write the log entry, set tasks to `done`, create follow-up tasks for
  anything left open or found broken.
- Over 20 done entries in an index: move the oldest to `docs/tasks/archive/` or
  `docs/log/archive/` and link the archive index from the main index.

## 4. Don't
- Don't write secrets, tokens or personal data into tasks or logs.
- Don't rewrite old log entries; add a new one that corrects them.
