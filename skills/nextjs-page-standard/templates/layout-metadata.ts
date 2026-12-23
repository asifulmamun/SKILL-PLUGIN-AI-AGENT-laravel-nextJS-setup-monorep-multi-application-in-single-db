// Root layout metadata (src/app/layout.tsx): default site name + tagline are always in the static
// <title>/<meta>, and every page only sets its own part through the template.
// Server build: the same object, plus generateMetadata() in dynamic pages.
import type { Metadata, Viewport } from "next";
import { SITE_DEFAULTS, SITE_URL, defaultTitle } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: defaultTitle(), template: `%s | ${SITE_DEFAULTS.name}` },
  description: SITE_DEFAULTS.tagline || undefined,
  applicationName: SITE_DEFAULTS.name,
  openGraph: { type: "website", siteName: SITE_DEFAULTS.name, title: defaultTitle(), description: SITE_DEFAULTS.tagline || undefined },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

// Each static page (server component file, no "use client"):
// export const metadata: Metadata = { title: "About us", description: "..." };
// The browser tab then shows "About us | <Site name>".
