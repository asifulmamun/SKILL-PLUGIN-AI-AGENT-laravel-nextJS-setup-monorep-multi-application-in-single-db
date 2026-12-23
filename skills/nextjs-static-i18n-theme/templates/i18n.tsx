"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import bnDict from "@/i18n/bn";
import enDict from "@/i18n/en";


/**
 * UI language: Bengali (default) or English, kept in the `app_lang` cookie (no /en or /bn URLs).
 * Static export pages are prerendered in Bengali; for English the init script hides the page
 * until the provider has switched (see langInitScript), so there is no Bengali flash.
 */
export type Lang = "bn" | "en";
export const LANG_COOKIE = "app_lang";
const DICTS: Record<Lang, unknown> = { bn: bnDict, en: enDict };
type Vars = Record<string, string | number | null | undefined>;

export const langInitScript = `(function(){try{var m=document.cookie.match(/(?:^|; )${LANG_COOKIE}=(bn|en)/);var l=m?m[1]:'bn';document.documentElement.lang=l;if(l==='en'){document.documentElement.classList.add('i18n-wait');setTimeout(function(){document.documentElement.classList.remove('i18n-wait')},1500);}}catch(e){}})();`;

export function readLang(): Lang {
  if (typeof document === "undefined") return "bn";
  const m = document.cookie.match(new RegExp(`(?:^|; )${LANG_COOKIE}=(bn|en)`));
  return m?.[1] === "en" ? "en" : "bn";
}

function lookup(dict: unknown, key: string): string | undefined {
  let cur: unknown = dict;
  for (const part of key.split(".")) {
    if (cur && typeof cur === "object" && part in (cur as Record<string, unknown>)) cur = (cur as Record<string, unknown>)[part];
    else return undefined;
  }
  return typeof cur === "string" ? cur : undefined;
}

/** Translate outside React (e.g. in plain helpers); prefer useT() in components. */
export function translate(lang: Lang, key: string, vars?: Vars): string {
  const raw = lookup(DICTS[lang], key) ?? lookup(DICTS.bn, key) ?? key;
  return vars ? raw.replace(/\{(\w+)\}/g, (_, k: string) => (vars[k] ?? "").toString()) : raw;
}

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Vars) => string;
  /** Label for an enum value sent by the API: enums.<group>.<value>, else the API's own label. */
  el: (group: string, v: { value: string; label: string } | null | undefined) => string;
};

const I18nContext = createContext<Ctx | null>(null);

// The cookie is the store; listeners re-render the provider when setLang() changes it.
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export function I18nProvider({ children }: { children: ReactNode }) {
  // Prerender (server snapshot) is Bengali; the browser reads the cookie.
  const lang = useSyncExternalStore(subscribe, readLang, () => "bn" as Lang);


  useEffect(() => {
    document.documentElement.classList.remove("i18n-wait");
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = l;
    listeners.forEach((fn) => fn());
  }, []);

  const value = useMemo<Ctx>(() => {
    const t = (key: string, vars?: Vars) => translate(lang, key, vars);
    const el = (group: string, v: { value: string; label: string } | null | undefined) => {
      if (!v) return "";
      return lookup(DICTS[lang], `enums.${group}.${v.value}`) ?? (lang === "bn" ? v.label : lookup(DICTS.en, `enums.${group}.${v.value}`) ?? v.label);
    };
    return { lang, setLang, t, el };
  }, [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT(): Ctx {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useT() needs <I18nProvider>");
  return ctx;
}
