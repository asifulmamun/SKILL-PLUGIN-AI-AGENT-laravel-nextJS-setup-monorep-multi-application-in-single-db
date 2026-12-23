---
name: frontend-pages
description: "<project> Next.js (server build): new page, URL, title/meta, form. Read first."
---

# <project> frontend pages (server build)

This project's Next.js frontend (`<frontend-folder>/`) runs as a **Node server** (`FRONTEND_MODE = "server"`,
`next start` under PM2 on port <prodPort>, behind <nginx/other>). Pages can fetch the Laravel API on
the server, so titles and content are in the HTML search engines read.

## URLs
- Clean paths: `/products/[slug]/`, `/blog/[slug]/` (folder `app/products/[slug]/page.tsx`).
- Data on the server: `fetch(`${process.env.API_URL_INTERNAL ?? process.env.NEXT_PUBLIC_API_URL}/products/${slug}`,
  { next: { revalidate: 300 } })`; missing record -> `notFound()`.
- Lists that change often: `revalidate` 60-300 s; user-specific pages (cart, account): client
  components with the JWT client, never cached on the server.

## Titles and meta
- Default (root layout): `<Site name> | <Tagline>`; pages: `Page | Site name` (`src/lib/site.ts`).
- Static page: `export const metadata = { title, description }`.
- Record page:
  ```ts
  export async function generateMetadata({ params }) {
    const { slug } = await params;
    const p = await getProduct(slug);                 // same cached fetch as the page
    if (!p) return {};
    return { title: p.name, description: p.summary, openGraph: { images: p.image ? [p.image] : [] },
             alternates: { canonical: `/products/${slug}/` } };
  }
  ```
- `app/sitemap.ts` and `app/robots.ts` list public pages and records.

## Forms
`useApiForm(path, initialValues)` from `src/lib/use-api-form.ts` in client components; no server
actions for API writes (the Laravel API stays the one place for rules and auth).

## Run and deploy
`pnpm build:frontend`, then `pnpm pm2:reload` (first time `pnpm pm2:start`). Port from
`package.json > devServers.apps.<key>.prodPort`. See README "Deploy".

## Checklist for a new page
1. Folder under `src/app/` (dynamic segment for records), `generateMetadata` for record pages.
2. Server fetch with `revalidate`; client components only where state is needed.
3. Text through `t()`, images with sizes, heavy parts with `next/dynamic`.
4. `pnpm build:frontend` passes; the page shows its title with JS turned off.
