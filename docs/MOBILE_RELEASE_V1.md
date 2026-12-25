# UNDEFINED COACHING — Mobile Release V1.0 / staging

Date: 26 December 2026. Publisher working name: UNDEFINED COACHING. Apple Developer and Google Play Console accounts not created yet. Do not submit, sign for store, or switch any endpoint to production.

## Architecture
- Expo SDK 56 pinned, React Native 0.85.3, iOS bundle ID and Android package com.undefinedathletics.coaching.staging. Android target 36; iOS SDK 26, Xcode 26.4+ required for actual build. The same existing Next.js staging application is presented in a restricted native WebView. No production Supabase configuration or tokens in the native client. Native offline searchable 680-exercise metadata and deadline-based rest timer complement current web functionality; animations and member data online only. No offline storage of private member data added. No native remote push yet, no universal links configured; PWA web push does not substitute for native push.
- Native checkout routes disabled pending store policy review; current web payment flows unchanged. Personal coaching vs digital subscriptions requires review, no claim of store approval. WebView is not final store UX; Apple 4.2 minimum functionality review remains. Native UI and device end-to-end testing required (auth confirmation, reset, file selection, 3D player, workout set recording, keyboard, accessibility, back navigation).
- User-initiated test deletion requests only. RLS separates user rows and does not grant update/delete. Operator fulfillment and data deletion inventory, retention/legal exceptions, session revocation, storage cleanup need implementation and approval before production. No real accounts deleted. Privacy page explicitly draft; not a final KVKK policy.

## Store readiness gates
- [ ] Legal publisher name, support email, final public privacy and deletion URL, retention/processing/transfer details and permissions disclosures; finalize health and fitness declarations, Google Data safety and Apple App Privacy.
- [ ] Developer accounts, identifiers and signing; unique production app IDs only after availability verification. Play Console testing requirement depends on account type; review when account exists.
- [ ] Decide mobile payment model; current native has no purchase path, web unchanged. Assess messaging/photo safety, reporting, blocking, support handling, age ratings and reviewer demo accounts.
- [ ] Native APNs/FCM token ownership, notification permission and opt-out, authenticated deep links/universal links; audited app signing and SDK declarations.
- [ ] Real Android/iOS device tests, simulator/package builds, screen captures, Turkish/English store listing, screenshots, accessibility and privacy audit. No submission until all required gates complete.

Official references: https://developer.apple.com/app-store/review/guidelines/ ; https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/ ; https://developer.apple.com/support/upcoming-requirements/ ; https://support.google.com/googleplay/android-developer/answer/11926878 ; https://support.google.com/googleplay/android-developer/answer/13327111 ; https://support.google.com/googleplay/android-developer/answer/14738291 ; https://docs.expo.dev/versions/v56.0.0/.

Internal Android APK uses the generated debug key only for staging and a release bundle so Metro is not required. This key and staging identifiers are not store credentials. iOS unsigned Release simulator job is manual; it is not an IPA or a TestFlight package. Android backup and unnecessary storage, overlay, microphone and location permissions are disabled; verify manifest merge and camera/file chooser on a physical device before release.
