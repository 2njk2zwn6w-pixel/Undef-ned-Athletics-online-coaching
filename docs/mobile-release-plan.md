# Undefined Athletics — iOS & Android release plan

Status: discovery and preparation. No production deployment or store submission has been made.

## Existing application
- Next.js 15 App Router with React 19 and Supabase SSR.
- The production web app must remain on `main` and retain server-side authentication and API functionality.
- A simple static `next export` / bundled WebView is not assumed to work.

## Implementation approach to validate
1. Inventory authenticated routes, API routes, cookies/session handling, camera/QR, notifications, file uploads and external payment links.
2. Compare Capacitor remote-hosted app shell versus a dedicated React Native/Expo client using the existing Supabase backend. Review Apple App Review 4.2 (minimum functionality) and store payment rules before selecting.
3. Keep mobile-specific configuration, native builds and test changes isolated on this branch.
4. Test sign-in, session persistence, coach/athlete roles, nutrition, training, appointment booking, camera, push and deep links on real iOS and Android devices.
5. Prepare privacy policy, account deletion, data disclosures, screenshots, signing, TestFlight and Play testing requirements.

## Release gates
- No secrets in repository.
- No automatic deployment from this branch to production.
- No store fees, certificates, or publishing without owner approval.
- Record device test results and resolve blockers before release.
