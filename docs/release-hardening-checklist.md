# Undefined Online Coaching — production release checklist

## Before every production release
- [ ] Open a PR targeting `release/v1-3-integration-candidate`; do not deploy unreviewed commits directly.
- [ ] Confirm `Code quality and release gate` passed: `npm ci`, TypeScript, automated tests, and production dependency audit.
- [ ] Review schema changes on staging first; never replay non-idempotent migrations in production.
- [ ] Check athlete A cannot view athlete B's profile, plans, check-ins, meals, or photos; a coach may only access assigned athletes. Use separate test accounts, never real student credentials.
- [ ] Confirm /api/health returns 200 when database is available and 503 when unreachable.
- [ ] Verify existing student and coach accounts can still log in.
- [ ] Check PT appointments, Sunday Form Check, workout logging, and nutrition logging.
- [ ] After deploy, check Railway deployment status SUCCESS and alert on 5xx.

## Real-device notification matrix (not replaceable by unit tests)
- iPhone Safari installed PWA: permission granted, denied, revoked, and app closed.
- Android Chrome PWA: permission granted, denied, revoked, and app closed.
- Test each with message, meal, water, workout, and Sunday check-in notifications.
- Verify notifications created in DB, claims/retry state, push provider acceptance, device delivery, notification tap and navigation.
- Re-subscribe after reinstall, test expired subscriptions, and check no duplicate notification for the same event.
- Report each device result as PASS/FAIL/NOT TESTED; successful cron or HTTP push handoff alone is NOT proof of phone delivery.

## Operational monitoring
- `/api/health` performs a read-only anonymous Supabase RPC, without exposing any student data.
- Railway healthcheck should point at `/api/health`, not the home page.
- Inspect Supabase Cron job history and `internal.ua_push_deliveries` failure counts.
- Review security advisors and flagged SECURITY DEFINER function privileges before changing any grants.
- Use staging for schema/security experiments; production student data must never be deleted during QA.
