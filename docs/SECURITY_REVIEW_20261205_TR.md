# Undefined Athletics - Security hardening verification (2026-12-05)

## Scope

Connected Supabase project: `undefined-online-coaching` (Free plan).
This is a targeted security review, not an independent penetration test or certification.

## Changes applied to the database

The following obsolete coach SaaS functions are no longer executable by `anon` or `authenticated`:
- `ua_start_coach_trial()`
- `ua_request_coach_plan(text,text)`
- `ua_admin_payment_queue()`
- `ua_admin_review_payment(uuid,boolean)`

The first two were disabled in the earlier private-coaching migration; the two legacy administrative RPCs were disabled in `revoke_obsolete_coach_saas_admin_rpcs`. Do not regrant these in older SQL files or a future migration. Active student-coaching payment RPCs remain available and guarded by `ua_is_platform_admin()`.

## Verified database checks

- 17/17 transaction-only tests in `tests/database-access.sql`: pass
- 20/20 transaction-only tests in `tests/workout-access.sql`: pass
- 10/10 additional athlete privilege checks: pass
- 13/13 anonymous permission/response checks: pass
- `public` tables with RLS disabled: zero
- `public` SECURITY DEFINER functions executable by `anon`: zero
- Remaining `authenticated_security_definer_function_executable` lints: 16. These are not necessarily vulnerabilities; they are *still callable by authenticated users* and retain elevated privileges. The main application routes rely on some of them. Do not revoke access indiscriminately.

The latter two custom checks were direct, rollback-only database queries executed against the linked project and are not included in the automated GitHub test suite. They do not prove every adversarial input and code path is safe.

## Remaining exposed privileged RPC categories (16)

**Invitations**: `create_coach_invite`, `preview_coach_invite`, `accept_coach_invite` — require signed-in accounts and validate token format, role, expiry and current user.

**Arena**: `arena_inventory`, `arena_save_character` — use `auth.uid()`, own-character and item unlock checks.

**Read-only helpers**: `get_my_profile_role`, `is_assigned_athlete`, `ua_is_platform_admin`, `ua_public_coach_owner`, `ua_push_public_key`. Access must continue to be reviewed for changes in roles or app features.

**Student enrollment and inquiries**: `ua_request_student_coaching_level`, `ua_request_advanced_coaching`, `ua_admin_student_coaching_queue`, `ua_admin_review_student_coaching`, `ua_admin_advanced_coaching_queue`, `ua_admin_mark_advanced_coaching`. Request creation checks student identity; administrative functions check platform-admin authorization. Authenticated-execute advisory is expected while they stay callable; a future architecture could move particularly sensitive operations behind a server API.

## Password protection

Supabase password-leak screening is a **Pro-or-higher** product feature and is unavailable on this Free project. Do not claim to have enabled it. A 12-character mixed-case, digit and symbol check was added on signup and recovery UI with automated tests. It is *client-side guidance only*, and cannot enforce a password policy against direct Auth API calls. Configure the strongest available **server-side** minimum length and character requirements in [Supabase Authentication settings](https://supabase.com/dashboard/project/rqynbageaxucjxipwbtq/auth/providers?provider=Email). Raising the server policy may require existing users to change weak passwords.

References:
- https://supabase.com/docs/guides/auth/password-security
- https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable

## Release caveats

Run end-to-end tests with authorized real accounts in a controlled environment, including coach invitation and acceptance, student enrollments, Form Check photo uploads, push permissions and owner approval. Do not use real student data for destructive tests. Review NPM dependency advisories separately.
