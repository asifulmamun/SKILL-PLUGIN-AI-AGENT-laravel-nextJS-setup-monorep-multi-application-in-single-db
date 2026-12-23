"use client";
// src/lib/use-api-form.ts: one way to build every CSR form that talks to the Laravel API.
// - Laravel 422 -> errors per field (first message), shown under each input.
// - 429 -> the server message ("try again in N seconds"), submit disabled until retry_after passes.
// - Network/500 -> one form-level message. Double submit is blocked while sending.
// Uses `api()` / `ApiError` from laravel-jwt-refresh-auth templates/api.ts.
import { useCallback, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";

type Method = "POST" | "PUT" | "PATCH" | "DELETE";

export function useApiForm<TValues extends Record<string, unknown>, TResult = unknown>(
  path: string,
  initial: TValues,
  opts: { method?: Method; auth?: boolean; onSuccess?: (data: TResult) => void; asFormData?: boolean } = {},
) {
  const [values, setValues] = useState<TValues>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const busy = useRef(false);

  const set = useCallback(<K extends keyof TValues>(key: K, value: TValues[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => {
      if (!((key as string) in e)) return e;
      const next = { ...e };
      delete next[key as string];
      return next;
    });
  }, []);

  const submit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      if (busy.current || blocked) return;
      busy.current = true;
      setSending(true);
      setErrors({});
      setMessage(null);
      try {
        let body: unknown = values;
        if (opts.asFormData) {
          const fd = new FormData();
          for (const [k, v] of Object.entries(values)) {
            if (v === undefined || v === null) continue;
            fd.append(k, v instanceof Blob ? v : String(v));
          }
          body = fd;
        }
        const data = await api<TResult>(path, { method: opts.method ?? "POST", body, auth: opts.auth });
        opts.onSuccess?.(data);
        return data;
      } catch (err) {
        if (err instanceof ApiError) {
          const fieldErrors = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v[0]]));
          setErrors(fieldErrors);
          setMessage(err.message);
          if (err.status === 429) {
            // Keep submit off until the limit resets.
            setBlocked(true);
            setTimeout(() => setBlocked(false), (err.retryAfter ?? 60) * 1000);
          }
        } else {
          setMessage("Something went wrong");
        }
      } finally {
        busy.current = false;
        setSending(false);
      }
    },
    [path, values, blocked, opts],
  );

  return { values, set, setValues, errors, message, sending, blocked, submit };
}
