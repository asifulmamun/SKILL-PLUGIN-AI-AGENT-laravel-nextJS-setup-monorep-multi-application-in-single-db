# Hosting -> TRUSTED_PROXIES and rate limit impact

Laravel's rate limiter keys on `$request->ip()`. That IP is only right when `TRUSTED_PROXIES` lists
exactly the machines that sit between the visitor and PHP.
- **Too few proxies trusted:** every visitor looks like the proxy's IP, so all of them share one
  limit and a busy minute gives everybody 429.
- **Too many trusted (`*` with no proxy):** anyone sends a fake `X-Forwarded-For` and skips every
  limit.

| Hosting (ask the user) | Who sits in front of PHP | `TRUSTED_PROXIES` |
|---|---|---|
| Local: XAMPP, Laragon, Herd, `artisan serve` | nobody | `127.0.0.1,::1` (rate limit usually `false`) |
| cPanel / shared, Apache or LiteSpeed direct | nobody | `127.0.0.1,::1` |
| cPanel with "NGINX with reverse proxy" (ea-nginx) | nginx on the same server | `127.0.0.1,::1` (needed: without it all users = 127.0.0.1) |
| VPS nginx + php-fpm | nobody (fastcgi passes the real address) | `127.0.0.1,::1` |
| VPS nginx in front of Apache / another app server | nginx on the same server | `127.0.0.1,::1` |
| Any of the above behind Cloudflare (orange cloud) | Cloudflare edge | add `cloudflare`, e.g. `127.0.0.1,::1,cloudflare` |
| Load balancer, Docker, Traefik, Kubernetes ingress | LB / ingress | its IP or private CIDR (e.g. `10.0.0.0/8`) only if nothing else reaches the app |
| Platform that strips and sets headers itself and the origin is closed | the platform | `*` only with the host's written guarantee |
| Unknown | - | ask; if still unknown keep `127.0.0.1,::1`, keep `RATE_LIMIT_ENABLED=false`, say so |

Cloudflare and the origin: with `cloudflare` trusted, a visitor who finds the server's real IP can
still send a fake header straight to it only if the origin accepts non-Cloudflare traffic; say so,
and suggest allowing only Cloudflare IPs at the firewall (a server item).

## How to check the IP the app sees (no code change on live)
- Sign in and look at the activity log / last-login IP, or the Laravel log line of a 429; compare
  with the user's own public IP. Same = correct. Proxy/Cloudflare IP for everyone = proxy missing.
- In tests the client is 127.0.0.1, which the default trusts. Test a direct visitor with
  `$this->withServerVariables(['REMOTE_ADDR' => '8.8.8.8'])->get(..., ['X-Forwarded-For' => '9.9.9.9'])`:
  `request()->ip()` must stay `8.8.8.8`; from a trusted proxy address it becomes `9.9.9.9`.

## Impact notes to give before switching rate limit on
- Needs a working cache store (`CACHE_STORE`): `database` needs the cache table, `file` needs a
  writable `storage/framework/cache`, `redis` needs Redis running. A broken store makes every
  request fail, not just limited ones.
- Shared office/school IPs: many real users behind one address hit the per-IP limits together;
  raise `RATE_LIMIT_GLOBAL_PER_MINUTE` or key signed-in users by user id (the template does).
- Payment gateway callbacks and webhooks: keep them out of the throttled groups.
- After changing `.env` on a server: `php artisan config:clear` (or `config:cache` again).
