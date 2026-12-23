---
name: nextjs-static-i18n-theme
description: "Next.js static export: cookie i18n, light/dark theme, X-Locale."
---

# Cookie i18n + no-flash theme for a Next.js static export

Static export cannot use Next's i18n routing or middleware, and the user wants clean URLs, so the
language lives in a cookie and the page is translated on the client.

## Templates (`templates/`)

| Template | Goes to |
|---|---|
| `i18n.tsx` | `src/lib/i18n.tsx`: `I18nProvider`, `useT()` → `t(key, vars)`, `el(group, enum)`, `setLang`, `langInitScript` |
| `dict-index.ts` | `src/i18n/<lang>/index.ts` (+ one JSON per namespace) |
| `i18n/<lang>/*.json` | starter `common`, `nav`, `enums` files that `dict-index.ts` imports |
| `check-i18n-keys.mjs` | root `scripts/`: `node scripts/check-i18n-keys.mjs` fails on a key missing in any language |
| `theme.ts` | `src/lib/theme.ts`: `themeInitScript`, `setTheme(dark)` |
| `layout-head.tsx` | root layout head scripts + the CSS lines |
| `SetLocale.php.stub` | Laravel API middleware: `$middleware->appendToGroup('api', SetLocale::class)` in `bootstrap/app.php` |

The templates use `bn` (default) and `en`, cookie `app_lang`, storage key `app_theme`: rename per
project (a short project prefix avoids clashes on shared localhost ports).

## Rules
- Pages are prerendered in the default language. For another language the init script hides
  `<body>` (`html.i18n-wait`, removed by the provider, 1.5 s safety timeout), so there is no flash.
- Never hard-code UI text: add the key to every language's JSON and use `t()`. Missing keys fall
  back to the default language, then to the key itself. Variables: `t("x.y", { n: 3 })` with `{n}`.
- Enums from the API come as `{ value, label }`; show `el("group", v)` so the client can translate
  `enums.<group>.<value>` and fall back to the API label.
- The fetch wrapper sends `X-Locale` from the cookie. The API writes messages in the default
  language in code and translates JSON `message` and validation `errors` with `lang/<lang>.json`.
- Theme: `localStorage` value, else `prefers-color-scheme`; `.dark` class on `<html>` before paint;
  semantic color tokens in CSS so both themes share components.
- Dark mode needs the Tailwind loader in `next.config.ts` (see `laravel-split-monorepo`); without it
  `@custom-variant` is ignored and no `dark:` class is built.
- Check: switch language and theme, reload, and confirm no flash and no layout jump; `pnpm lint`
  and a typecheck pass; `node scripts/check-i18n-keys.mjs` passes.
