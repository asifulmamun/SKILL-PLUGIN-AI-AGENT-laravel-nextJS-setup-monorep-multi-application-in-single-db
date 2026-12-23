const API_PORT = process.env.NEXT_PUBLIC_API_PORT || "8000";

/**
 * API base URL.
 * - NEXT_PUBLIC_API_URL set (production): used as is.
 * - Empty (development): same host as the page + NEXT_PUBLIC_API_PORT, so
 *   http://localhost:3000 -> http://localhost:8000 and
 *   http://192.168.x.x:3000 -> http://192.168.x.x:8000 without any change.
 */
export function apiUrl(): string {
  const fixed = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (fixed) return fixed.replace(/\/$/, "");
  if (typeof window !== "undefined") return `${window.location.protocol}//${window.location.hostname}:${API_PORT}/api/v1`;
  return `http://localhost:${API_PORT}/api/v1`;
}
