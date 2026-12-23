---
name: security-check
description: "Manual security audit of a Laravel (+ Next.js) repo: report only; fixes only with `fix`."
argument-hint: "[fix] [fix S-01,S-03] [commit] [path]"
disable-model-invocation: true
---

# Security check (manual only)

Runs only when the user types `/security-check` (or
`/asifulmamun-laravel-next-setup-monorep-single-db:security-check`). Never start it on your own.

Arguments: `$ARGUMENTS`

## Modes
| Call | What happens |
|---|---|
| `/security-check` | Ask the setup questions, then **report only.** Read, grep, run read-only commands. Change no file (except the setup keys the user chose), install nothing, never commit or push. |
| `/security-check <path>` | Report only, limited to that folder/app. |
| `/security-check fix` | Check, then fix every finding that has a standard fix (rules below), then report. |
| `/security-check fix S-01,S-03` | Fix only those IDs from the last report (re-check them first). |
| add `commit` | After fixes and green tests, commit. Without it: print the commit message only. |

After a report-only run, the user can reply `fix`, `fix S-02,S-05` or `fix all`; treat that like
the matching `fix` call. Anything else (a question, "ok") is not a go-ahead to change code.
Push only when the user says push, in that message.

## Questions first (every run, before any check or change)
First read what the repo already says (`.env.example`, `config/security.php`, `docs/deploy*`,
`.htaccess`, nginx files, README, AGENTS.md). Then ask, in ONE message, only what the files do not
answer, and show what you found so the user can confirm it ("I see an nginx config in docs/deploy:
VPS nginx + php-fpm?"):
1. **Project:** new, or existing? If existing: is it live now, and on which branch/server?
2. **Hosting:** local (XAMPP/Laragon), cPanel/shared (Apache or LiteSpeed), cPanel with NGINX
   reverse proxy, VPS nginx + php-fpm, nginx in front of Apache, Docker/load balancer, other?
   Cloudflare (orange cloud) or another proxy/CDN in front?
3. **Rate limit:** `RATE_LIMIT_ENABLED` true (on) or false (off)? Default is false.
4. **Where to change:** `.env.example` only, local `.env` too, or nothing now (live/server `.env`
   is always the user's to edit; give them the steps). On an existing project ask it plainly:
   "May I add/update these keys in `.env.example` and your local `.env`?" and list the keys with
   their values. Yes = update them. No or no answer = change nothing and print the lines to add
   as a suggestion.

No answer, or "don't know": keep `RATE_LIMIT_ENABLED=false` and `TRUSTED_PROXIES=127.0.0.1,::1`,
and say in the report that this is what stays and why. Never guess the hosting for a live site.

Before changing anything from these answers, tell the user the impact in a few lines (who could
get 429, what changes on the live site, what to run after: `config:clear`), using
`templates/hosting-proxies.md`. The answers are the go-ahead for these settings only:
- **New project:** add the missing keys (`RATE_LIMIT_ENABLED`, `TRUSTED_PROXIES`, `RATE_LIMIT_*`,
  `CSP_MODE`) to `.env.example` and, if they said so, local `.env`, with the chosen values; add
  `config/security.php` and the limiters if missing. Keys that already exist keep their value
  unless the user chose a new one. Every limit number is an env key, so the user can change any
  limit in `.env` later without touching code.
- **Rate limit set to true (or limiters added):** also add the 429 handling below, so a user who
  hits a limit sees why and when to try again.
- **Existing / live project:** do the same in the repo where they said, and for the server write
  exact steps: keys and values to add to the server `.env`, commands to run, how to check the IP
  the app sees, how to turn it off again (`RATE_LIMIT_ENABLED=false`).
Every other finding still waits for `fix`.

## Hard rules (every mode)
0. Report mode changes no file except the rate-limit/proxy settings the user chose in the
   questions above.
1. Never start dev servers, queues or watchers; never call the live site or send real requests to
   payment/SMS/mail providers. Static reading + tests only.
2. Never install or upgrade packages without asking. `composer audit` and `npm/pnpm audit` are
   read-only and allowed. Upgrades: list the exact command; run it only on the user's yes.
3. Never print a secret value in the report. Say `APP_KEY found in config/x.php:12`, not the key.
4. Secrets found in git: report them as "rotate this key" (only the user can rotate). Never
   rewrite git history unless the user asks for that by name.
5. Ground every finding in a file and line (or a command's output). No guessed findings; mark
   anything you could not confirm as `unverified`.
6. Live data: a fix must not drop or rewrite production data. Schema changes go in a new
   migration; ask first if a fix needs a destructive migration.
7. Fix mode: smallest standard fix, same code style, one feature test per fix where it can be
   tested (403, 419, 429, validation error, no double charge). Run the full test suite after.
   If tests fail and the cause is not obvious, stop and report.

## Steps
1. Read `AGENTS.md` / `README`, `composer.json`, `package.json`, `bootstrap/app.php`,
   `config/*.php`, `routes/*.php`, `.env.example`. Note the Laravel version and layout (Single or
   Split, see `laravel-split-monorepo`); in a monorepo check each app.
2. Routes and middleware: `php artisan route:list --json` (or read `routes/*.php` if artisan cannot
   boot). This is the map for auth, permission, throttle and HTTP-method checks.
3. Go through the checklist below. Use the greps as a start, then read the code around each hit.
4. Dependencies: `composer audit --format=json`; `pnpm audit --json` / `npm audit --json` where a
   lockfile exists.
5. Report (format below). In fix mode: fix, test, then report what changed and what is left.
6. Fix mode only: write a log entry per `task-log-manage`; open items that need the user (key
   rotation, server config, package upgrades) become tasks.

## Checklist
### A. Config, secrets, debug
- `APP_DEBUG=false` and `APP_ENV=production` expected in prod; `.env.example` must not ship
  `APP_DEBUG=true` as the only hint. Debug tools (Telescope, Debugbar, Ignition routes,
  `phpinfo()`, `dd(`/`dump(` left in code) not reachable in production.
- `git ls-files | grep -E '\.env$|\.pem$|\.key$|id_rsa|\.sql$|\.zip$'` -> nothing tracked.
- Secrets in code/history: `git grep -nE "(sk_live|pk_live|AKIA[0-9A-Z]{16}|BEGIN (RSA )?PRIVATE KEY|password\s*=>\s*'[^']+')"`
  and `git log -p -S` for a found value. `.env.example` has keys with empty or fake values only.
- `env()` used only inside `config/*.php` (outside it, `config:cache` turns values into null:
  that silently empties keys and secrets).
- `public/` is the only web root; no backups, `.git`, `storage`, `.env` reachable (note as a
  server item if it depends on the host).

### B. Rate limiting and real client IP
- A global per-IP limit on the `web` (and `api`) group, plus stricter named limiters for: sign-in,
  sign-up, password reset, OTP send and OTP verify, contact/review forms, checkout/order place,
  coupon apply, search. Keys: IP for anonymous, IP + email/phone for sign-in and OTP, user id
  when signed in.
- One switch: `RATE_LIMIT_ENABLED` (default `false`). When false every limiter is unlimited except
  the SMS/email code ones, which stay on because each code costs money. All numbers come from
  `config/security.php` -> `env('RATE_LIMIT_...', default)`, with the same defaults written in
  `.env.example`; a key missing from `.env.example` is a finding (Low), and the skill adds it.
  Templates: `templates/security.php.stub`, `templates/rate-limit.boot.stub`,
  `templates/env.security.example.txt`.
- **Trusted proxies decide the IP the limiter sees.** `trustProxies(at: '*')` without a proxy in
  front lets anyone send a fake `X-Forwarded-For` and get a fresh limit each request. No trusted
  proxy behind Cloudflare/a load balancer makes every visitor share one IP and locks everyone
  out. Use `TRUSTED_PROXIES` from env: default `127.0.0.1,::1`, add `cloudflare` behind Cloudflare,
  a LB's IP/CIDR behind a load balancer, `*` only with the host's guarantee. Pick it from the
  hosting answer with `templates/hosting-proxies.md`; a value that does not fit the hosting is High.
- **A hit limit must be clear to the user** (finding Medium if not): JSON/fetch gets 429 with
  `{message, retry_after}` and `Retry-After`; a form post goes back to the form with the message
  (`throttle` error) and the typed input (never passwords/codes); a page visit shows
  `errors/429.blade.php` with a countdown; JS callers show the message and disable the button until
  `retry_after` passes. Text through `__()` so `lang/bn.json` can translate it. Templates:
  `throttle-response.bootstrap.stub`, `429.blade.php.stub`, `throttle-alert.blade.php.stub`,
  `throttle-fetch.js.stub`. In a Next.js frontend, the API client shows the same message.
- Unauthenticated routes that send SMS or email cost money: limit per phone/email AND per IP,
  and per day as well as per minute.

### C. Authentication
- Sign-in: `session()->regenerate()` after login, `invalidate()` + `regenerateToken()` on logout;
  blocked/inactive accounts refused at login and on every request (middleware), not only hidden.
- Same message for unknown account and wrong password (no user enumeration), also on reset and
  OTP send.
- OTP: created and checked on the server only; stored hashed or with expiry; single use; max
  attempts then lock; compared with `hash_equals`; never returned in a response, flash, log or
  test fixture in production code; a sign-up that "verifies" a phone must check the code server
  side, not trust a hidden field.
- Password reset: Laravel broker or equal (hashed token, expiry, single use).
- Social login: provider email must be verified before linking to an existing account; keep the
  `state` check; feature off when keys are empty.
- JWT APIs: follow `laravel-jwt-refresh-auth` (refresh rotation, revoke on reuse).

### D. Authorization
- Every admin/staff route has `permission:` / `can:` middleware or a policy call; Blade
  `@can` only hides buttons, the server must refuse too (`laravel-spatie-permission`).
- IDOR: records loaded by id from the request are scoped to the owner
  (`$request->user()->orders()->findOrFail($id)`), for customers AND vendors (a vendor cannot
  read or change another vendor's product, order or payout).
- View-only roles cannot reach store/update/destroy routes.
- Protected accounts (system/super admin) cannot be blocked, demoted or deleted by others.

### E. Requests, CSRF, mass assignment
- State-changing actions use POST/PUT/PATCH/DELETE with CSRF; no GET link that cancels, deletes,
  pays, approves or logs out. Check every CSRF exception (webhooks only): `preventRequestForgery(except:)`
  / `validateCsrfTokens(except:)` in `bootstrap/app.php`, or `VerifyCsrfToken::$except` on old apps;
  `originOnly: true` must not be on unless every form is same-origin.
- `$guarded = []` or wide `$fillable` together with `$request->all()` / `->fill($request->input())`
  lets users set `role`, `status`, `is_admin`, `balance`, `price`, `vendor_id`. Use
  `$request->validated()` / `only()`.
- Open redirects: `redirect($request->input('redirect'))` / `intended` with user input -> allow
  only relative paths or own host.
- SSRF: `Http::get()` / `file_get_contents()` with a user URL.

### F. Injection and XSS
- SQL: `git grep -nE "DB::raw|whereRaw|orderByRaw|selectRaw|havingRaw|DB::(select|statement)\("`
  -> any user input must be a binding; `orderBy($request->sort)` needs an allow-list.
- XSS: `git grep -n "{!!"` -> only trusted or purified HTML; user rich text (product description,
  reviews) purified on save; `x-html` in Alpine and `dangerouslySetInnerHTML` in React the same;
  data into `<script>` via `@json` / `Js::from`, never `{!! json_encode() !!}` of user data.
- Code/command: `eval`, `unserialize` of user data, `shell_exec`/`exec`/`system`/`proc_open`,
  `Storage::` or `file_*` paths built from request input (path traversal).

### G. File uploads
- Validation by allow-list: `mimes:` + `mimetypes:` + `max:`; images through `image` rule; SVG and
  HTML refused (or sanitized) because they run script.
- Stored name generated (`hashName()` / UUID), never the client name or client extension;
  that also stops two uploads with the same name from overwriting each other.
- Public uploads cannot run as code: no `.php` / `.phtml` / `.phar` in `public/` upload folders
  (`find public -path '*upload*' -name '*.ph*'`), and the server refuses PHP there
  (`.htaccess` / nginx rule: a server item).
- Private files (invoices, IDs) on a non-public disk, served by a controller that checks access.

### H. Payments, money, stock
- Gateway callbacks/IPN: signature or server-to-server validation checked; amount, currency and
  order id compared to the stored order; idempotent (unique gateway transaction id, already-paid
  orders ignored). A webhook whose secret/key is empty must refuse every request, not accept all.
- Totals, delivery charge, discounts and commission recomputed on the server; never trust prices
  or totals from the form.
- Wallet, balance, stock, coupon usage and points: changed inside `DB::transaction` with
  `lockForUpdate()` or an atomic `increment`/`decrement` with a `where` guard; refund/restock
  happens once per order/return (state check in the same transaction).
- Money columns `decimal`, not `float`; rounding in one place.

### I. Sessions, cookies, HTTPS, headers
- Production: `SESSION_SECURE_COOKIE=true`, `http_only=true`, `same_site=lax` (or `strict`),
  HTTPS forced (`URL::forceScheme('https')` when behind a proxy, or a server redirect).
- Security headers on every response (`templates/SecurityHeaders.php.stub`):
  `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`,
  `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, HSTS only on HTTPS in
  production.
- CSP: inline `<script>`/Alpine expressions and `@push` scripts break a strict CSP. Default to
  `Content-Security-Policy-Report-Only` (env `CSP_MODE=report-only|enforce|off`); a real enforced
  CSP needs nonces (`Vite::useCspNonce()`) and Alpine's CSP build, so report it as a task, not
  a quick fix.
- CORS (`config/cors.php`): no `*` with `supports_credentials=true`; origins from env.

### J. Dependencies
- `composer audit`, `pnpm/npm audit`: list package, advisory, fixed version, whether it is in
  production code or dev-only. Abandoned packages and EOL PHP/Laravel/Node versions as Medium.

### K. Logging, errors, data
- No passwords, OTPs, tokens, full card data or national IDs in logs, activity log or exceptions
  (`git grep -nE "Log::(info|debug).*(password|otp|token)"`).
- Custom error pages; stack traces never shown in production.
- Admin actions audited (`laravel-staff-activity-log`); failed sign-ins logged.

### L. Next.js / frontend (when present)
- No secrets in `NEXT_PUBLIC_*` or the built JS; tokens per `laravel-jwt-refresh-auth` (not in
  localStorage); `dangerouslySetInnerHTML` only with purified HTML; API URL from env.

### M. Server items (report only, cannot fix from the repo)
Web root is `public/`, directory listing off, no PHP in upload folders, `expose_php=Off`,
`.git`/`.env` blocked, PHP version supported, HTTPS certificate, backups. List them for the user.

## Severity
- **Critical:** remote code run, auth bypass, free orders/money, secrets exposed publicly.
- **High:** IDOR, missing permission on a write route, SQL injection, stored XSS, no rate limit on
  sign-in/OTP, webhook without verification.
- **Medium:** missing headers, weak upload checks with no code-run path, reflected XSS needing a
  click, vulnerable dependency without a known path, unthrottled public forms.
- **Low / Info:** hardening, best practice, defence in depth.

## Report format (chat; short)
```
Security check: <app/path> @ <branch> <short sha>   Mode: report | fix
Setup: <new|existing, live?> · <hosting> · RATE_LIMIT_ENABLED=<true|false (default, not chosen)> · TRUSTED_PROXIES=<value>
Changed for setup: <files and keys, or "nothing"> · Server steps: <list, or "none">
Critical 0 · High 2 · Medium 3 · Low 1

| ID | Sev | Area | Where | Problem | Standard fix |
|---|---|---|---|---|---|
| S-01 | High | Rate limit | bootstrap/app.php:22 | trustProxies('*') with no proxy: fake IP skips limits | TRUSTED_PROXIES from env |

Checked, no issue: <one line, areas only>
Could not check: <server items, unverified>
Next: reply `fix`, `fix S-01,S-03`, or run `/security-check fix`.
```
Fix mode adds: `Fixed: S-01 (file, test)`, `Left for you: S-04 rotate key, S-07 server rule`,
tests run and result, then the commit message (commit only with `commit`):
```
fix(security): <short title>

- Target: security check findings S-01..S-0N
- Done: <one line per fixed ID>
- Stuck: <left for the user and why, or "none">
- Tests: <command> -> <result>
```

## Templates (`templates/`)
- `security.php.stub` -> `config/security.php` (limits, trusted proxies, CSP mode from env).
- `rate-limit.boot.stub` -> limiters and trusted proxies for `AppServiceProvider::boot()` +
  the `bootstrap/app.php` lines.
- `SecurityHeaders.php.stub` -> `app/Http/Middleware/SecurityHeaders.php`.
- `env.security.example.txt` -> append to `.env.example` (defaults the user can change in `.env`).
- `throttle-response.bootstrap.stub` -> `bootstrap/app.php` `withExceptions`: 429 as JSON, back to
  the form with a message, or the 429 page.
- `429.blade.php.stub` -> `resources/views/errors/429.blade.php` (wrap in the project's layout).
- `throttle-alert.blade.php.stub` -> the `throttle` message in the main layout(s) or busy forms.
- `throttle-fetch.js.stub` -> `handleThrottle()` for fetch/axios callers (Alpine or Next.js).
- `hosting-proxies.md` -> hosting to `TRUSTED_PROXIES` table, how to check the real IP, impact
  notes to tell the user before turning rate limit on.
Change names and numbers to fit the project; keep existing limiters instead of adding a second set.
Checked on Laravel 13.49: off by default (no 429), on: limits return 429, code limits always on,
JSON 429 has `message`/`retry_after`, a form post returns to the form with the message and input
(no codes), a page visit shows the 429 page, headers set, a fake `X-Forwarded-For` is ignored with no
trusted proxy and used when `TRUSTED_PROXIES` names the proxy (`cloudflare` keyword too), `config:cache` works.
