"use client";
// src/lib/site-provider.tsx: runtime site name/tagline from the API, with the env defaults
// as the first value, so the static <title> is never empty and admin changes show without a rebuild.
// API: GET /site -> { name, tagline } (public, cached on the server). Wrap it in the root layout:
// <SiteProvider>{children}</SiteProvider>
import { createContext, useContext, useEffect, useState } from "react";
import { SITE_DEFAULTS, type SiteInfo } from "@/lib/site";
import { apiUrl } from "@/lib/api-url";

const KEY = "site_info";
const SiteContext = createContext<SiteInfo>(SITE_DEFAULTS);

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [site, setSite] = useState<SiteInfo>(SITE_DEFAULTS);

  useEffect(() => {
    let alive = true;
    // Session cache: one API call per visit, not per page.
    const load = async (): Promise<SiteInfo | null> => {
      const cached = sessionStorage.getItem(KEY);
      if (cached) {
        try {
          return { ...SITE_DEFAULTS, ...JSON.parse(cached) };
        } catch {
          sessionStorage.removeItem(KEY);
        }
      }
      const r = await fetch(`${apiUrl()}/site`, { headers: { Accept: "application/json" } });
      const data = r.ok ? await r.json() : null;
      if (!data?.name) return null;
      const next = { name: String(data.name), tagline: String(data.tagline ?? "") };
      sessionStorage.setItem(KEY, JSON.stringify(next));
      return next;
    };
    load()
      .then((next) => {
        if (alive && next) setSite(next);
      })
      .catch(() => undefined); // keep the env defaults
    return () => {
      alive = false;
    };
  }, []);

  return <SiteContext.Provider value={site}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);
