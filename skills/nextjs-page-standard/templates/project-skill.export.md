---
name: frontend-pages
description: "<project> Next.js (static export): new page, URL, title/meta, form. Read first."
---

# <project> frontend pages (static export)

This project's Next.js frontend (`<frontend-folder>/`) is a **static export** (`FRONTEND_MODE = "export"`
in `next.config.ts`), hosted on <host, e.g. Cloudflare Pages>. There is no Node server in
production: every page is pre-built HTML, and data comes from the Laravel API in the browser.

## URLs (the rule people trip on)
- Fixed pages only: `/about/`, `/products/`, `/account/orders/` (folder + `page.tsx`, trailing slash).
- A record is chosen with a **query string**, never a path segment:
  `/products/view/?id=42`, `/blog/post/?slug=hello`. Folders like `app/products/[id]/` do NOT work
  for data from the API (they would need every id at build time).
- Read it with `useSearchParams()` inside a client component wrapped in `<Suspense>`:
  ```tsx
  // app/products/view/page.tsx
  import { Suspense } from "react";
  import ProductView from "./product-view";          // "use client" component
  export const metadata = { title: "Product" };       // pre-rendered fallback title
  export default function Page() { return <Suspense fallback={<Skeleton />}><ProductView /></Suspense>; }
  ```
- Links: `<Link href={`/products/view/?id=${p.id}`}>`. Keep old URLs working when renaming a page
  (Cloudflare `_redirects` file in `public/`).

## Titles and meta
- Default for every page (already in the root layout): `<Site name> | <Tagline>`; pages: `Page | Site name`.
  Values: `NEXT_PUBLIC_SITE_NAME`, `NEXT_PUBLIC_SITE_TAGLINE`, overridden at runtime by `GET /api/v1/site`
  (`src/lib/site-provider.tsx`).
- Static page: `export const metadata = { title: "About us", description: "..." }` in `page.tsx`.
- Record page: in the client component `usePageMeta(record?.name, record?.summary)`
  (`src/lib/use-page-meta.ts`). Search engines that don't run JS see the static fallback title.

## Forms
`useApiForm(path, initialValues)` from `src/lib/use-api-form.ts`: field errors under inputs, top
message, submit disabled while sending or rate limited. Validation in Laravel.

## Checklist for a new page
1. Folder under `src/app/`, `page.tsx` + `metadata` (or `usePageMeta` for API data).
2. Any record -> query string + `<Suspense>`.
3. Text through `t()` (i18n), images with sizes, heavy parts with `next/dynamic`.
4. `pnpm build:frontend` passes (it fails on a dynamic path without static params).
5. Add the page to the nav/sitemap list if it is public.
