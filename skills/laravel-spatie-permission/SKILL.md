---
name: laravel-spatie-permission
description: Laravel Spatie roles/permissions on admin guard; new admin feature.
---

# Laravel + Spatie: config-driven roles and permissions

Generic pattern, no product logic. Ask the user first: role names, guard names (staff guard,
any portal guard), the system admin email, and which areas the `admin` role must NOT get.

## 1. Install (give the command; do not run installs yourself unless allowed)

`composer require spatie/laravel-permission` in the staff (admin) app and every Blade portal app
(checked with 8.6; the stubs also fit 6.x/7.x).
Never in a JWT API app for end users: they have no roles. No `vendor:publish` needed; copy the
templates below instead.

## 2. Templates (`templates/`)

| Template | Goes to |
|---|---|
| `permissions.php.stub` | `config/permissions.php`: features → abilities per guard, built-in role rules, `protected_roles`, `system_admin_email` |
| `permission.php.stub`, `cache.php.stub` | `config/` of every app using Spatie (shared `permission` cache store, fixed prefix; replace `{{project}}`). `team_resolver` must stay a class name: `null` crashes every boot on v7+ |
| `create_permission_tables.php.stub` | the app that owns migrations: Spatie tables WITHOUT foreign keys |
| `create_admins_table.php.stub` | the app that owns migrations: the `admins` table the `Admin` model needs |
| `auth.admin.snippet.stub` | admin `config/auth.php`: guard `admin` (default) + provider `admins` (+ portal guards) |
| `PermissionMatrix.php.stub` | `app/Support/`: reads the config, expands rules like `['*', '!roles.*']` |
| `SyncPermissions.php.stub` | `app/Console/Commands/` → `php artisan permissions:sync` |
| `Admin.php.stub` | staff model (`HasRoles`, guard `admin`, `isSystemAdmin()`) |
| `AppServiceProvider.boot.stub` | `boot()`: morph map, `Gate::before`, never-grantable gates |
| `RoleController.php.stub` | role list, create, permission matrix, delete (built-ins protected) |
| `StaffController.php.stub` | staff CRUD on the admins table; roles synced with `syncRoles()` |
| `EnsureAdminIsActive.php.stub` | middleware: logs out staff deactivated while signed in |
| `AdminSeeder.php.stub`, `DatabaseSeeder.snippet.stub` | seeders: run `permissions:sync`, then create the first super admin from env |
| `env.example.txt` | lines for the admin app's `.env` and `.env.example` |
| `AdminTestCase.php.stub` | `tests/TestCase.php` with `staff([...roles])` helper and the JWT `withToken()` fix (Single layout) |
| `PermissionTest.php.stub` | `tests/Feature/`: the rules below as tests (adjust URLs) |

Replace `{{Vendor}}` / `{{project}}` where present. Role and staff controllers call
`App\Support\Audit::log()`; take it from the `laravel-staff-activity-log` skill, or add a no-op
`Audit` class if the project has no activity log.

## 3. Who is who (three levels, two tables)

| Account | Table / guard | Spatie? | Power |
|---|---|---|---|
| System admin | one row in `admins`, e-mail = `SYSTEM_ADMIN_EMAIL` | not a role | passes every check via `Gate::before`, even with no role; cannot be deleted |
| `super_admin` | `admins`, guard `admin` | built-in role | every permission + roles, staff, activity log |
| `admin` | `admins`, guard `admin` | built-in role | everything except roles, staff and the areas the user excludes |
| Custom staff roles | `admins`, guard `admin` | roles made by a super admin | only the permissions ticked in the matrix |
| End users | `users`, guard `api` (JWT) | **no Spatie** | no roles; access is checked by ownership in the API |

## 4. Rules

- **Config is the only source.** A new feature adds `'feature' => ['view', 'create', ...]` to
  `config/permissions.php`, then `php artisan permissions:sync` (also in every deploy and in
  `DatabaseSeeder`). Removed abilities are deleted and detached by the sync. Names are
  `feature.ability`.
- **Automatic setup, no clicking:** `migrate --seed` (and every deploy) runs `permissions:sync`,
  which creates every permission from config, gives `super_admin` all of them, and creates `admin`
  with everything except `roles.*` and `staff.*`. A feature added to the config later is created
  on the next sync and given to `super_admin` and to `admin` (unless its rule excludes it).
  `AdminSeeder` then creates the first super admin from `ADMIN_SEED_*`; set `SYSTEM_ADMIN_EMAIL`
  to the same e-mail so that account can never be locked out.
- **Built-in roles** (never deletable, `protected_roles`): `super_admin` gets every staff-guard
  permission on every sync. `admin` gets `['*', '!roles.*', '!staff.*', ...]` (no role or staff
  management, plus any sensitive area the user names, e.g. `!settings.fees`); new matching
  permissions are added on sync, manual edits are kept. Each portal guard has one built-in role.
- **Staff** live in `admins`, created only by a super admin (no registration). Roles are chosen in
  the staff form. **Bug to avoid:** unset `roles` from the validated data before `create()` /
  `update()`; it is not a column (the stub does this; the test covers it).
- **`SYSTEM_ADMIN_EMAIL`** in `.env` and `.env.example`: `Gate::before` returns true for it, with
  or without a role; it cannot be deleted from the staff screen.
- **Never-grantable abilities** (e.g. `activity_logs.view`): `Gate::define(..., fn () => false)`
  and keep them OUT of `config/permissions.php`. Only `Gate::before` (system admin, super_admin)
  passes them, so no custom role and not even `admin` can get them.
- **Checks:** routes `->middleware('can:feature.ability')` (goes through the Gate, so the bypass
  works); Blade `@can` for menus and buttons. Portal apps check their own guard the same way.
- **Settings screens** follow the same rule: `settings.view` to open, `settings.update` to save,
  a separate ability (e.g. `settings.fees`) for sensitive groups, each on its own route.
- **Several apps, shared tables:** `Relation::enforceMorphMap([...])` with the same short names in
  every app, and the shared `permission` cache store so a role change is seen everywhere at once.
  Add portal guards to the admin app's `config/auth.php` too (Spatie needs them to manage those roles).
- **No foreign keys:** when deleting a role, permission, admin or portal account, delete their rows
  in `model_has_roles`, `model_has_permissions`, `role_has_permissions` in code.
- Document the feature list in `docs/features/permissions.md` and add a project skill
  `add-feature-permission` that repeats: config → `permissions:sync` → `can:` route → `@can` Blade.

## 5. Verify

```bash
php artisan permissions:sync   # twice: second run must print "0 new, 0 removed"
php artisan test --filter=PermissionTest
```
Covered: admin lacks `roles.*`/`staff.*`/activity log, super_admin has everything, custom role
gets only its permissions, `SYSTEM_ADMIN_EMAIL` passes without a role, built-in roles cannot be
deleted, staff can be saved with roles. Report what was and was not run.
