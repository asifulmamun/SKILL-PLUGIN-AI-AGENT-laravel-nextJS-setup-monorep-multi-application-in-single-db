---
name: nextjs-page-standard
description: "Next.js: rules for every new page/form: title+meta, API forms, speed."
---

# Next.js page standard (every page, every form)

Follow this whenever you create or change a page, layout or form in a Next.js frontend. It works
in both frontend modes; read the project's mode first (`FRONTEND_MODE` in `next.config.ts`, also
written in AGENTS.md). If there is no mode yet, ask (setup question below) before building pages.

## Frontend mode (asked once at setup, by `laravel-split-monorepo` / `agentic-setup`)
| | `export` (static) | `server` |
|---|---|---|
| Hosting | Cloudflare Pages, any static host/CDN, cPanel folder | Node: VPS + PM2, or a Node host |
| Cost / ops | none, no process to keep alive | a Node process, port, restarts (PM2) |
| Per-record SEO (product name in `<title>` for Google) | client only: crawlers that run JS see it, others see the default title | full: `generateMetadata` from the API |
| Dynamic routes | query strings (`/item/?id=12`) or ids known at build | `/item/[slug]` from the API, ISR (`revalidate`) |
Default when the user does not choose: `export`. Record the choice in AGENTS.md.

**Static export and URLs:** a path segment from the API (`/products/42/`) does not work, because
every path must exist at build time; use a query string (`/products/view/?id=42`) read with
`useSearchParams()` inside `<Suspense>`. Only `server` mode gets clean dynamic paths.

**Project skill (written at setup):** once the mode is known, `agentic-setup` copies
`templates/project-skill.export.md` or `templates/project-skill.server.md` to the project's
`.claude/skills/frontend-pages/SKILL.md` (fill `<project>`, folder, host, port) and lists it in
AGENTS.md's skills table and `docs/skills-map.md`. That project skill is the one agents follow for
pages in that project (it also works for agents without this plugin); this plugin skill is the
source it was made from. If the mode changes later, replace the project skill with the other
template.

## Titles and meta (every page)
Templates: `site.ts` -> `src/lib/site.ts`, `layout-metadata.ts` -> root `layout.tsx`,
`site-provider.tsx` -> `src/lib/site-provider.tsx`, `use-page-meta.ts` -> `src/lib/use-page-meta.ts`,
`SiteController.php.stub` -> Laravel `GET /api/v1/site`.
- The static default is always there: `<title>` = `Site name | Tagline` and the tagline as the
  description, from `NEXT_PUBLIC_SITE_NAME` / `NEXT_PUBLIC_SITE_TAGLINE` (in `.env.example`).
  Page titles use the template `Page | Site name`.
- Runtime override: `SiteProvider` loads name/tagline from `GET /api/v1/site` once per visit
  (session cache), so an admin change shows without a rebuild; the env values stay as fallback.
- Static content page (no API data in the title): server component file with
  `export const metadata = { title: "About us", description: "..." }`.
- Page whose title depends on API data:
  - `export` mode: client component + `usePageMeta(record?.name, record?.summary)`; while loading
    the default title shows. Keep a static `metadata` export in the route's `layout.tsx` (e.g.
    `title: "Products"`) so the pre-rendered HTML already has a sensible title.
  - `server` mode: `export async function generateMetadata({ params })` that fetches the record
    from the API (`fetch(url, { next: { revalidate: 300 } })`), with `notFound()` for a missing one.
- Every page: one `<h1>`, a real `description`, no duplicate titles across pages, `lang` on
  `<html>` matching the language (`nextjs-static-i18n-theme` updates it).

## Forms (CSR, through the API)
Template `use-api-form.ts` -> `src/lib/use-api-form.ts` (uses `api()`/`ApiError` from
`laravel-jwt-refresh-auth`; it carries `retryAfter` for 429).
- Every form: `const f = useApiForm("/contact", { name: "", email: "" })`, `<form onSubmit={f.submit}>`,
  `value={f.values.x}` + `onChange={(e) => f.set("x", e.target.value)}`, the field error under each
  input (`f.errors.x`), `f.message` at the top, submit `disabled={f.sending || f.blocked}`.
- Validation lives in Laravel (FormRequest); the client only checks what helps typing (required,
  type="email"). Field names match the API keys so 422 errors land on the right input.
- Files: `useApiForm(path, values, { asFormData: true })`.
- A hit rate limit shows the server's "try again in N seconds" message and keeps the button off
  (pairs with `security-check`'s throttle response).
- Never put secrets or admin-only endpoints in the frontend; auth via the JWT client only.

## Speed (apply on every page)
- Server components by default; `"use client"` only on the parts that need state, effects or
  browser APIs. Keep client components small and low in the tree.
- `next/image` with `width`/`height` (or `fill` + `sizes`) on every image; `priority` only on the
  first visible (LCP) image. In `export` mode images are unoptimized: upload them already resized
  (WebP), and the API should return sized variants.
- `next/link` for internal links; `next/dynamic` for heavy widgets below the fold (charts, editors,
  maps), with a fixed-height placeholder so the layout does not jump.
- Fonts: system stack or `next/font/local` (no CDN), see `laravel-split-monorepo`.
- Data: one request per screen where possible; show skeletons with fixed sizes; cache read-only
  lists in memory for the visit; debounce search inputs (300 ms).
- No large libraries for small jobs (moment, lodash full, icon packs): import single icons, use
  `Intl` for dates and money.
- Check before handing over: `pnpm build` passes and the route table shows no unexpected
  client-only pages; Lighthouse on the main pages (performance, SEO, accessibility) when the user
  runs the app.

## Not here
Cookie i18n and theme: `nextjs-static-i18n-theme`. API client and JWT: `laravel-jwt-refresh-auth`.
Ports, PM2, hosting: `laravel-split-monorepo`.
