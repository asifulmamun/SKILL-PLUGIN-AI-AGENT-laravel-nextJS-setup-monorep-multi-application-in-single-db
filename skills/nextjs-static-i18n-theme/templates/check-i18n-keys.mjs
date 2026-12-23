// Usage: node scripts/check-i18n-keys.mjs [frontend/src/i18n]
// Fails when a key exists in one language's JSON files but not in another's.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] ?? "frontend/src/i18n";
const langs = readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

const flat = (obj, prefix = "") =>
  Object.entries(obj).flatMap(([k, v]) => (v && typeof v === "object" ? flat(v, `${prefix}${k}.`) : [`${prefix}${k}`]));

const keys = Object.fromEntries(
  langs.map((lang) => {
    const files = readdirSync(join(root, lang)).filter((f) => f.endsWith(".json"));
    const all = files.flatMap((f) => flat(JSON.parse(readFileSync(join(root, lang, f), "utf8")), `${f.replace(/\.json$/, "")}.`));
    return [lang, new Set(all)];
  }),
);

let missing = 0;
for (const a of langs) {
  for (const b of langs) {
    if (a === b) continue;
    for (const k of keys[a]) if (!keys[b].has(k)) { console.log(`${b}: missing ${k} (exists in ${a})`); missing++; }
  }
}
console.log(missing ? `${missing} missing key(s).` : `OK: ${langs.join(", ")} have the same keys.`);
process.exit(missing ? 1 : 0);
