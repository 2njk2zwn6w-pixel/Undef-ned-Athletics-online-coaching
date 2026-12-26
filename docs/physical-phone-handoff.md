# Physical phone handoff (staging only)

## Android: verified exact APK

- Source: `173ca41bc588e7af231d1af5c4f9bb972e7069b9`; test binary build run 51915780386.
- [Private GitHub Actions APK artifact](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51915780386/artifacts/17900220850) (requires repository access).
- Extract `app-release.apk` and verify SHA-256 `56cbd2ae4f99511833caabc86762c783ef65c36398a2211e905cb60bbc04ae2a`.
- Package `com.undefinedathletics.coaching.staging`; native libraries include arm64-v8a, armeabi-v7a, x86 and x86_64. Exact APK passed Android 15/16 and 16 KiB emulator tests. It is not a Play Store package.
- Use a dedicated test Android phone. If using Android SDK platform tools, enable USB debugging temporarily, authorize only your own computer, verify the selected phone, and run `adb install app-release.apk` only if the staging app is absent. Do not use uninstall, force overwrite, clear-data, or downgrade commands on any existing production app. If staging is already installed, confirm its identity and data-handling plan first. Confirm the visible TEST label and use only synthetic test credentials; turn off USB debugging when finished.
- Record model (no serial/IMEI), OS version, page size where available, exact tested artifact digest and [physical acceptance checklist](physical-device-qa.md).

## iPhone: device-signed build still required

The existing iOS simulator archive is not installable on a physical iPhone. The focused simulator recheck and a separate iPhoneOS arm64 compile are both tracked in CI. The latter intentionally uses no signing credentials or provisioning; an output from it is **not** an installable IPA.

For a first private physical test, a Mac with suitable Xcode, the exact staging source, an Apple Account (Personal Team or authorized developer team), and a paired iPhone are required. Apple's official Personal Team option permits on-device testing without paid membership, subject to seven-day provisioning expiry and capability limits. If Xcode rejects the shared staging identifier or a capability, stop and use an approved unique **staging-only** identifier or the authorized team after documenting the new candidate; never modify the production ID.

1. Check out the exact source commit above on the trusted Mac, install Node 22, run `npm ci` in `mobile`, and run `npx expo prebuild --platform ios --no-install`; run `pod install` in `mobile/ios`.
2. Open `mobile/ios/UndefinedCoachingTEST.xcworkspace` in Xcode. Select the test app target, Release configuration, and a connected physical iPhone. Under Signing & Capabilities, choose an owner-authorized Personal Team or developer team. Do not export or send Apple credentials, signing keys or device IDs.
3. Pair the iPhone, follow the operating-system Developer Mode confirmation only on the owner's test device, and build/run from Xcode. Keep the staging endpoint and TEST label. Rebuild/reinstall when provisioning expires; disable Developer Mode when testing is complete if no longer required.
4. Record the signed installed candidate's source and actual build/artifact identity. Run the 13 physical cases. A fresh iOS device build is not the same binary as the simulator archive, so repeat relevant checks. No real member data or live requests.

Official references:
- https://developer.apple.com/help/account/basics/about-your-developer-account
- https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device
- https://developer.android.com/tools/adb

Paid company developer accounts and separate signed distribution artifacts remain necessary for store submission.
