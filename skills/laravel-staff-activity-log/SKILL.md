---
name: laravel-staff-activity-log
description: "Laravel activity_logs: staff/system audit, super admin only."
---

# Staff-only activity log (own table)

## Templates (`templates/`, replace `{{Vendor}}`; Single layout: `{{Vendor}}\Core` → `App`)

| Template | Goes to |
|---|---|
| `create_activity_logs_table.php.stub` | migrations of the app that owns them |
| `ActivityLog.php.stub`, `Activity.php.stub` | shared code (`packages/core` Models + Support) or `app/` (fix namespaces) |
| `Audit.php.stub` | admin `app/Support/Audit.php`: `Audit::log($action, $targetType, $targetId, $meta)` for staff writes |
| `boot.stub` | each app's `AppServiceProvider` + admin routes |
| `ActivityLogController.php.stub` | admin controller; add `activity/index` and `activity/show` Blade views (filters: type, actor, action prefix, target, level; 50 per page) |

## Rules
- Columns: `log_type` (audit | money | system | security), `level`, `actor_type` (admin | user |
  system), `actor_id`, `actor_label` (e-mail at the time), `action` (`feature.verb`), `target_type`,
  `target_id`, `message`, `meta` JSON, `ip`, `user_agent`, `url`, `app`, `created_at`. Append-only:
  no updates, no deletes from the UI.
- Write rows only through `Activity::log()` (request context is filled in). Staff writes call
  `Audit::log()` right after the change; money moves call `Activity::money()` inside the same flow.
- Laravel warnings and worse are copied in by the `MessageLogged` listener; it guards against
  recursion and swallows its own failure (the database may be what failed).
- Never put secrets in `meta` (passwords, tokens, card or bank numbers).
- Access: gate `activity_logs.view` is defined as `false` and kept out of the permission config,
  so only `Gate::before` (system admin email, super_admin) opens it. See `laravel-spatie-permission`.
  Test: the `admin` role gets 403, super_admin and the system admin get 200.
