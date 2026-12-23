// Rebuilds the skills table in README.md from each skills/<name>/SKILL.md header.
//   node scripts/update-readme.mjs          write the table and the version line
//   node scripts/update-readme.mjs --check  exit 1 if README.md is out of date (for CI / before a push)
// Only the parts between the <!-- skills:start/end --> and <!-- version:start/end --> markers change.
// Skills never read README.md; it is for people browsing the repo.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const plugin = JSON.parse(readFileSync(join(root, ".claude-plugin/plugin.json"), "utf8"));
const readmePath = join(root, "README.md");

function frontmatter(text) {
  const m = /^---\n([\s\S]*?)\n---/.exec(text);
  const data = {};
  if (!m) return data;
  for (const line of m[1].split("\n")) {
    const kv = /^([\w-]+):\s*(.*)$/.exec(line);
    if (kv) data[kv[1]] = kv[2].replace(/^["']|["']$/g, "").trim();
  }
  return data;
}

const rows = readdirSync(join(root, "skills"), { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(root, "skills", d.name, "SKILL.md")))
  .map((d) => {
    const text = readFileSync(join(root, "skills", d.name, "SKILL.md"), "utf8");
    const fm = frontmatter(text);
    const name = fm.name || d.name;
    const title = (/^#\s+(.+)$/m.exec(text.replace(/^---[\s\S]*?---/, ""))?.[1] ?? "").trim();
    const manual = fm["disable-model-invocation"] === "true";
    const runs = manual ? `manual: \`/${plugin.name}:${name}\`` : "auto (loads when a prompt matches)";
    const cell = (s) => s.replace(/\|/g, "\\|");
    return { manual, line: `| \`${name}\` | ${runs} | ${cell(title)} | ${cell(fm.description ?? "")} |` };
  })
  .sort((a, b) => Number(a.manual) - Number(b.manual) || a.line.localeCompare(b.line));

const table = [
  `${rows.length} skills, version ${plugin.version}. Generated from each skill's header by \`node scripts/update-readme.mjs\`.`,
  "",
  "| Skill | Runs | What it is | Use it for |",
  "|---|---|---|---|",
  ...rows.map((r) => r.line),
].join("\n");

function replaceBlock(text, tag, body) {
  const re = new RegExp(`(<!-- ${tag}:start -->)[\\s\\S]*?(<!-- ${tag}:end -->)`);
  if (!re.test(text)) throw new Error(`README.md has no <!-- ${tag}:start --> / <!-- ${tag}:end --> markers`);
  return text.replace(re, `$1\n${body}\n$2`);
}

const current = readFileSync(readmePath, "utf8");
let next = replaceBlock(current, "skills", table);
next = replaceBlock(next, "version", `Version: **${plugin.version}**`);

if (process.argv.includes("--check")) {
  if (next !== current) {
    console.error("README.md is out of date: run node scripts/update-readme.mjs");
    process.exit(1);
  }
  console.log("README.md is up to date.");
} else {
  writeFileSync(readmePath, next);
  console.log(`README.md updated: ${rows.length} skills, version ${plugin.version}.`);
}
