"use client";
// src/lib/use-page-meta.ts: per-page title/description for client pages (static export, or
// any page whose title comes from API data). Server build pages use generateMetadata instead.
//   usePageMeta(product?.name, product?.summary);   // "Blue shirt | Site", default while loading
import { useEffect } from "react";
import { pageTitle } from "@/lib/site";
import { useSite } from "@/lib/site-provider";

function setMeta(selector: string, attr: "name" | "property", key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", value);
}

export function usePageMeta(title?: string | null, description?: string | null) {
  const site = useSite();

  useEffect(() => {
    const full = pageTitle(title, site);
    document.title = full;
    setMeta('meta[property="og:title"]', "property", "og:title", full);
    const desc = description?.trim() || site.tagline;
    if (desc) {
      setMeta('meta[name="description"]', "name", "description", desc);
      setMeta('meta[property="og:description"]', "property", "og:description", desc);
    }
  }, [title, description, site]);
}
