# Undefined Athletics mobile prototype (not production ready)

This is an isolated **Capacitor remote-hosted proof of concept**, not a store-ready app. The main Next.js SSR application remains deployed on its existing server. This prototype requires an explicitly supplied HTTPS **staging** origin. Do not point it at production for early testing.

## Local setup (Node 22+, Android Studio for Android, macOS/Xcode for iOS)

```sh
cd mobile
npm install
UA_MOBILE_URL=https://YOUR-STAGING-HOST.example npx cap add android
UA_MOBILE_URL=https://YOUR-STAGING-HOST.example npx cap add ios
UA_MOBILE_URL=https://YOUR-STAGING-HOST.example npm run cap:sync
```

Replace the example host with a real trusted HTTPS staging origin. The Android/iOS native folders are intentionally **not generated yet**; they require local native toolchains. Capacitor's remote `server.url` is normally intended for live reload, not production distribution. Treat this as a technical experiment only. Production architecture will be selected after testing and review of store rules.

## Device acceptance checklist
- Login/logout and Supabase SSR cookies persist after app restart
- Coach and athlete routes render correctly
- Password recovery and auth callback/deep links work
- Camera/QR permissions and photo upload work
- Web Push is **not assumed to work** in native WebViews; design native push separately
- External payment/WhatsApp links and back navigation work
- No secrets or admin credentials are bundled
- Apple 4.2 minimum functionality and app payment rules are reviewed

No builds, real-device tests, store accounts, or publishing have been completed.
