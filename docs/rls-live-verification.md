# 10 Dec 2026 — Security and push validation

## Production SQL permission verification
- `public.notifications` did not grant SELECT or UPDATE to `authenticated` despite owning RLS policies.
- Granted SELECT and column-scoped UPDATE(read_at); verified that anon cannot SELECT and authenticated cannot UPDATE(body).
- The policy `notifications_read_own` allows only `user_id = auth.uid()`; update policy also checks ownership.
- Read-only test with role/JWT claims observed only the chosen athlete's records and no unrelated notifications. This is a role-impersonated DB test, **not** a login/phone end-to-end test.
- Source migration: `supabase/notifications_permissions.sql`.
- No user notifications or student records were modified.

## Release gate
- Railway production service has a server-side build command requiring typecheck, unit tests, and npm production dependency audit *before* `next build`.
- GitHub Action checks PRs and release push; branch protection / required status checks still need GitHub repository admin privileges if not configured.
- Railway build failure must prevent any new deployment from becoming active; verify after release.

## Remaining validation
- Test separate authenticated accounts for coach, assigned athlete, unassigned athlete, inactive account.
- Verify security of SECURITY DEFINER RPC functions before changing access.
- Device delivery matrix: iOS installed PWA, Android Chrome PWA, permission handling, opt-out, app closed, retries/deduplication. Worker-accepted push is not proof of on-device arrival.
- Check notification unread count and behavior after a user reads an alert.
