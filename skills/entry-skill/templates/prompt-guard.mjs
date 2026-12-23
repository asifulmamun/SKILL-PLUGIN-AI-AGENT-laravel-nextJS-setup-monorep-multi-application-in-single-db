#!/usr/bin/env node
// UserPromptSubmit hook (one process per prompt, short output).
// 1) Usage: stay inside the plan/Duet/agent limit; extra (paid) usage only when THIS prompt says so.
// 2) Open questions: one line only when docs/open-questions.md has "- [ ]" items.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

let prompt = "";
try {
  prompt = JSON.parse(readFileSync(0, "utf8") || "{}").prompt || "";
} catch {}

// Explicit per-prompt permission, e.g. "extra usage ok", "allow extra usage", "এক্সট্রা ইউজ করো".
const extraOk = /(allow|use|ok|permit)\w*\s+extra\s+usage|extra\s+usage\s+(ok|allowed|permitted|yes)|এক্সট্রা\s*ইউজ(েস)?\s*(করো|করতে পারো|এর পারমিশন|অনুমতি)|extra\s+use\s+koro/i.test(prompt);

console.log(
  extraOk
    ? "[usage] Extra usage allowed for this prompt only."
    : "[usage] Included limit only; near limit or extra (paid) usage needed: stop and ask.",
);

const q = join(process.env.CLAUDE_PROJECT_DIR || process.cwd(), "docs", "open-questions.md");
if (existsSync(q)) {
  const n = readFileSync(q, "utf8").split("\n").filter((l) => /^\s*- \[ \]/.test(l)).length;
  if (n) console.log(`[questions] ${n} open in docs/open-questions.md: ask first.`);
}
