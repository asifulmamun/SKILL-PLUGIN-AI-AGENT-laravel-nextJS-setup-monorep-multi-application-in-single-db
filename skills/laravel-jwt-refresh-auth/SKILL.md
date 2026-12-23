---
name: laravel-jwt-refresh-auth
description: Laravel API JWT login, rotating refresh tokens, frontend client.
---

# Laravel API JWT with rotating refresh tokens

## 1. Install
API app: `composer require firebase/php-jwt` (give the command). No Sanctum/Passport, no sessions:
`SESSION_DRIVER=array`.

## 2. Templates (`templates/`)

| Template | Goes to |
|---|---|
| `JwtService.php.stub` | API `app/Services/`: issue, decode, refresh (rotate), revoke, revokeAll |
| `jwt.php.stub` | API `config/jwt.php` (`JWT_SECRET` ≥ 32 chars, `JWT_TTL_MINUTES`, `JWT_REFRESH_TTL_DAYS`) |
| `create_refresh_tokens_table.php.stub` | the app that owns migrations |
| `RefreshToken.php.stub` | shared models (`packages/core`) or `app/Models` (fix the namespace) |
| `AppServiceProvider.jwt.stub` | API `boot()`: `Auth::viaRequest('jwt')` + rate limiters |
| `AuthTokenTest.php.stub` | API `tests/Feature/`: rotation and reuse tests |
| `AuthController.php.stub` | API `app/Http/Controllers/Api/V1/`: register, login, refresh, logout, me |
| `api-routes.php.stub` | API `routes/api.php` (needs `api:` + `apiPrefix: 'api/v1'` in `bootstrap/app.php`, see `laravel-split-monorepo`) |
| `User.php.stub` | shared `User` with `status` + `isActive()` (Single: add both to `App\Models\User` instead) |
| `add_status_to_users_table.php.stub` | the app that owns migrations: `users.status` (`active` default) |
| `api.ts` | frontend `src/lib/api.ts`: fetch wrapper, token store, single-flight refresh (imports `apiUrl` from `api-url.ts` of `laravel-split-monorepo`) |

Replace `{{Vendor}}` / `{{project}}` (Single layout: `{{Vendor}}\Core` → `App`). The `User` model needs `isActive()`.
`config/auth.php`: `'api' => ['driver' => 'jwt', 'provider' => 'users']`, default guard `api`, users provider model = that `User`.

## 3. Rules

- Endpoints: `POST auth/login|register` → `issue()`; `POST auth/refresh {refresh_token}` →
  `refresh()`; `POST auth/logout {refresh_token}` → `revoke()`; `GET auth/me` behind `auth:api`.
  Put the first four under `throttle:auth`.
- Store only `sha256(refresh_token)`. Every refresh locks the row (`lockForUpdate`) inside
  `DB::transaction`, revokes it and issues a new pair.
- **Reuse of a revoked token = theft signal → revoke every live token of that user.**
  Never throw inside the transaction for this branch: the exception rolls back the revoke.
  Return a marker, then `revokeAll()` and respond 401 after the commit (the stub does this).
- Suspending a user: `revokeAll($user->id)`; the guard also rejects inactive users on each request.
- Access token claims: `iss`, `sub`, `iat`, `nbf`, `exp`, `jti`, `typ=access`; decode checks
  `iss` and `typ`. Keep the access TTL short (≈60 min).
- Client: keep both tokens in localStorage; on a 401 (not for `/auth/*`) refresh once — one shared
  promise so parallel requests do not each rotate — then retry once; on failure clear tokens and
  dispatch a logout event. Never log tokens.
- Tests: the api guard caches its user for the whole test, so a test that uses two tokens needs a
  `withToken()` override that calls `$this->app['auth']->forgetGuards()`.

## 4. Verify
`php artisan test --filter=AuthTokenTest` (rotation, old token rejected, reuse revokes the newer
token too). Report what was and was not run.
