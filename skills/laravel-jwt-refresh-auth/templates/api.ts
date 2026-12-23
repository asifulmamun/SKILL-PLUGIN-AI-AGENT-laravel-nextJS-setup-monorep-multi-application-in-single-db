import { apiUrl } from "./api-url"; // laravel-split-monorepo templates/frontend/api-url.ts
export { apiUrl };
import { readLang } from "./i18n"; // from nextjs-static-i18n-theme; or return a fixed locale
export type TokenPair = { access_token: string; token_type: "Bearer"; expires_in: number; refresh_token: string };

/**
 * Fetch wrapper for the Laravel API (app/).
 * - Adds the JWT access token.
 * - On 401, refreshes once with the stored refresh token (single-flight) and retries.
 * - Throws ApiError with the server message and validation errors.
 */
const ACCESS_KEY = "app_access";
const REFRESH_KEY = "app_refresh";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
    public errors: Record<string, string[]> = {},
    /** Seconds to wait after a 429 (security-check throttle response). */
    public retryAfter?: number,
  ) {
    super(message);
  }

  first(field: string): string | undefined {
    return this.errors[field]?.[0];
  }
}

export const tokenStore = {
  get access() {
    return typeof window === "undefined" ? null : localStorage.getItem(ACCESS_KEY);
  },
  get refresh() {
    return typeof window === "undefined" ? null : localStorage.getItem(REFRESH_KEY);
  },
  set(pair: Pick<TokenPair, "access_token" | "refresh_token">) {
    localStorage.setItem(ACCESS_KEY, pair.access_token);
    localStorage.setItem(REFRESH_KEY, pair.refresh_token);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

let refreshing: Promise<boolean> | null = null;

async function refreshTokens(): Promise<boolean> {
  const refresh = tokenStore.refresh;
  if (!refresh) return false;
  refreshing ??= fetch(`${apiUrl()}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", "X-Locale": readLang() },
    body: JSON.stringify({ refresh_token: refresh }),
  })
    .then(async (res) => {
      if (!res.ok) {
        tokenStore.clear();
        return false;
      }
      tokenStore.set((await res.json()) as TokenPair);
      return true;
    })
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

export type Query = Record<string, string | number | boolean | null | undefined | (string | number)[]>;

export function buildQuery(query?: Query): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined || value === "") continue;
    if (Array.isArray(value)) value.forEach((v) => params.append(`${key}[]`, String(v)));
    else params.set(key, String(value));
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  query?: Query;
  auth?: boolean;
}

export async function api<T>(path: string, opts: RequestOptions = {}, retried = false): Promise<T> {
  // The API answers messages in this language (cookie app_lang, see lib/i18n.tsx).
  const headers: Record<string, string> = { Accept: "application/json", "X-Locale": readLang() };
  const isForm = typeof FormData !== "undefined" && opts.body instanceof FormData;
  if (opts.body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  const token = tokenStore.access;
  if (token && opts.auth !== false) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${apiUrl()}${path}${buildQuery(opts.query)}`, {
      method: opts.method ?? "GET",
      headers,
      body: opts.body === undefined ? undefined : isForm ? (opts.body as FormData) : JSON.stringify(opts.body),
    });
  } catch {
    throw new ApiError("Network error", 0, "network");
  }

  if (res.status === 401 && token && !retried && !path.startsWith("/auth/")) {
    if (await refreshTokens()) return api<T>(path, opts, true);
    window.dispatchEvent(new Event("auth:logout"));
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const retry = Number(data?.retry_after ?? res.headers.get("Retry-After")) || undefined;
    throw new ApiError(data?.message ?? "Something went wrong", res.status, data?.code, data?.errors ?? {}, retry);
  }
  return data as T;
}
