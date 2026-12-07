# Mobile architecture audit — 2026-12-07

## Verified in main
- `app/dashboard/page.tsx` is a server component using `@supabase/ssr` and `getUser()` to protect role-specific dashboard content. It is force-dynamic.
- `middleware.ts` refreshes Supabase SSR sessions.
- `app/auth/callback/route.ts` exchanges auth codes for server sessions and redirects to dashboard.
- `app/api/foods/usda/route.ts` and other server API routes exist.
- `app/manifest.ts` configures PWA standalone display and app icons.
- `app/dashboard/v2/push-opt-in.tsx` uses browser service workers, Web Push and VAPID subscriptions, with iOS standalone-browser checks.

## Consequences
1. Do not attempt a static Next.js export as the existing app requires server-side routing and auth.
2. A Capacitor remote URL shell may preserve the hosted web app, but must be validated for Apple minimum functionality, authentication cookies, navigation, camera/file permissions, push behavior and store payment policies. Do not assume Web Push works inside a native WebView.
3. A native client (Expo/React Native) backed by Supabase is a fallback if store compliance and device integration require native screens; this has a larger implementation cost.
4. Review deep-link recovery and account deletion flows before store submission.

## Next engineering gate
- Audit login and Supabase cookie configuration, QR/camera, file upload, app payments and push triggers.
- Decide architecture after a test prototype on real devices.
- Do not deploy this branch to production or create store listings yet.
