# Daily Motivation — implementation contract

## Scope
Only the primary owner account may create, schedule, cancel or send daily motivation messages. Recipients are athletes with an active membership AND an active coach relationship to the owner at dispatch time. Never broadcast to all athletes or other coaches' athletes.

## Suggested data
- daily_motivation_messages: id, owner_id, title, body, status (draft/scheduled/sending/sent/cancelled), scheduled_at, sent_at, created_at
- daily_motivation_deliveries: id, message_id, athlete_id, in_app_notification_id, push_status, created_at; unique(message_id, athlete_id)
- Use existing notifications and push subscription infrastructure where possible.

## Security
- Server-side verify owner role using authenticated session and configured primary owner ID; do not trust client-supplied owner IDs.
- Select eligible athletes via existing athlete_coaches and membership status logic; validate schema before implementing.
- Enforce RLS: only owner can manage messages; athlete can read only their own deliveries; service role handles dispatch.
- Recheck membership and coach relationship at dispatch time, not schedule creation time.
- Idempotent send via unique deliveries; protect concurrent scheduler runs.
- No push when no valid subscription/permission; in-app notification still persists.

## UI
- Owner-only coach dashboard: Günlük Motivasyon, message composer, preview, Send now, Schedule, history, recipient count, send status.
- Athlete: notification opens message detail and message history.
- Timezone: Europe/Istanbul; scheduled messages handled server-side.

## Acceptance
1. Owner's active athlete receives exactly one in-app notification.
2. Other coach's athlete, inactive athlete, coach user receive none.
3. Non-owner cannot call dispatch API even by crafting requests.
4. Push works on opted-in supported iOS/Android PWA installations.
5. Scheduled sends are idempotent and retry safely.
6. Existing check-in, PT, nutrition, messaging and notifications still pass regression tests.

## Deployment
Implement on this feature branch, run typecheck/build/tests, test with safe test accounts, merge only after verification; deploy via existing Railway integration and verify live. Do not send a test broadcast to real athletes.
