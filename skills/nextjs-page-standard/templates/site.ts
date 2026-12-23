// src/lib/site.ts: one place for the site name, tagline and title format.
// Defaults come from env at build time; the API can override them at runtime (see SiteProvider).
export type SiteInfo = { name: string; tagline: string };

export const SITE_DEFAULTS: SiteInfo = {
  name: process.env.NEXT_PUBLIC_SITE_NAME || "<project>",
  tagline: process.env.NEXT_PUBLIC_SITE_TAGLINE || "",
};

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/** Home/default title: "Name | Tagline" (or just the name). */
export function defaultTitle(site: SiteInfo = SITE_DEFAULTS): string {
  return site.tagline ? `${site.name} | ${site.tagline}` : site.name;
}

/** Page title: "Page | Name". Empty page title falls back to the default title. */
export function pageTitle(title: string | null | undefined, site: SiteInfo = SITE_DEFAULTS): string {
  const t = title?.trim();
  return t ? `${t} | ${site.name}` : defaultTitle(site);
}
