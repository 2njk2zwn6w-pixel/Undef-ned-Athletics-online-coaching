# No-Mac iPhone testing — staging only

**Current candidate update (2026-12-26):** Source `0d5fb689f13da4d402a4f46ab5b9d199f089ec0a` is the active staging candidate. The archived iPhoneOS/IPA evidence below is for older source `173ca41bc588e7af231d1af5c4f9bb972e7069b9`, not the current build. The current unsigned iPhoneOS target and simulator are being rechecked; no current signed device IPA is available. Follow the current [physical phone handoff](physical-phone-handoff.md). Do not install or upload older evidence as the latest build.

## Decision
The owner has no Mac and has not opened the company Apple Developer account. Continue with our existing GitHub macOS runners for simulator QA and the unsigned iPhoneOS ARM64 compile. Neither a simulator archive nor an unsigned IPA can be installed on the owner's iPhone.

### First path: remote physical-device lab (account and approval required)
- Candidate: TestMu AI Real Device Plus Live, because its official docs describe live microphone input/audio injection on selected physical iPhones (17 Pro/17 iOS 26, 16 iOS 18, 15 iOS 17). This may test the on-device recognition pipeline but **does not prove the physical microphone hardware or gym acoustic performance**. Do not claim live speech passed without observed actual results. Their docs describe re-signing but do not establish that our unsigned archive is accepted; their published installation guidance calls for a signed IPA. Before buying or uploading, confirm unsigned IPA acceptance, re-signing, on-device SFSpeechRecognizer compatibility with React Native, tr-TR/en-US offline models, live input privacy and retention, and exact plan costs. No provider account, upload or purchase has been made.
- Fallback: AWS Device Farm supports packaging iPhoneOS app bundles into IPA and re-signs for its physical-device lab. Confirm unsigned IPA acceptance before uploading. AWS remote-control documentation does not establish this app's live microphone recognition capability; use for non-audio flows unless independently confirmed.
- BrowserStack documents IPA re-signing, but the documented audio injection path is Android-only. Sauce Labs audio injection excludes React Native. Do not treat either service as proof of iOS voice recognition.
- Upload only a private staging build to an explicitly approved provider account; never public URLs, source repository access, signing keys, company account credentials, real member data or real personal speech recordings. Synthetic accounts and non-sensitive commands only. Provider video/logs may record screens and inputs. Restrict access, confirm retention/deletion, delete the test artifact and test evidence from the provider after review as appropriate.

## Build preparation
The iPhoneOS ARM64 compile has succeeded, and the lab-only IPA was independently verified byte-for-byte. See the pinned evidence below. To regenerate if needed, in Python 3.11+:

```sh
python3 qa/ios-cloud-lab-package.py <verified-unsigned-device-archive.tar.gz> \
  --sha256 <approved-device-archive-sha256> \
  --output undefined-coaching-staging-UNSIGNED-LAB-ONLY.ipa
```

The helper verifies the exact archive digest, iPhoneOS Mach-O ARM64, staging bundle ID and endpoint, microphone/camera permission strings, native voice module, privacy manifest and absence of embedded provisioning before generating an IPA-shaped ZIP. It does not sign or upload the app. An unsigned IPA is merely a lab-input candidate and cannot be installed directly. Stop if the selected provider requires a signed input.

## Remote test sequence
1. Select a physical iPhone with current iOS and confirm the staging TEST label.
2. Run TR/EN localization, search/favorites and restart persistence; test timer completion/reset, network recovery, permission and notification behavior using the existing 13-case physical checklist.
3. For an approved provider supporting iOS live input, use short, non-sensitive Turkish and English test commands. Verify that on-device voice recognition works, preview comes before action, cancel/background stops recognition, and fallback remains available. Explicitly record **remote injected audio** rather than physical microphone hardware validation. If provider rewrites the speech layer, changes entitlements, lacks offline language models, or cannot verify the route, mark speech as blocked.
4. Record app/OS/device model and candidate digest, provider session ID, test results and any re-signing differences. Do not record device serials, live credentials, or personal member information. Do not count remote input as a pass for the mandatory hands-on microphone/noise test.

## Final hands-on path without buying a Mac
After the approved company Apple Developer account exists, use an authorized cloud iOS build service (e.g. Expo EAS) or existing GitHub macOS CI with approved signing. Deliver the signed internal candidate via TestFlight to the owner's iPhone. This avoids buying a local Mac. TestFlight requires Apple Developer Program membership and App Store Connect provisioning. The company account, final signing and any third-party services remain owner decisions; staging and production are separate. Repeat live microphone and actual gym noise tests on the owner's phone before store readiness.

Official documentation:
- https://www.testmuai.com/support/docs/audio-injection-manual/
- https://www.testmuai.com/support/docs/ios-entitlements/
- https://www.testmuai.com/blog/how-to-install-ipa-on-iphone/
- https://docs.aws.amazon.com/devicefarm/latest/developerguide/apps.html
- https://docs.aws.amazon.com/devicefarm/latest/developerguide/remote-access.html
- https://www.browserstack.com/docs/app-automate/appium/audio-injection
- https://docs.saucelabs.com/mobile-apps/features/audio-injection/index.html
- https://docs.expo.dev/tutorial/eas/ios-development-build-for-devices/
- https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/

## Historical verified physical-target build and lab package (older source, 2026-12-26)

- Native iPhoneOS arm64 compilation passed on both Apple Silicon and Intel macOS runners: [51925478630](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51925478630) and [51925992302](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51925992302/job/160544036571).
- Private lab-only IPA and device archive: [artifact 17904265929](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51925992302/artifacts/17904265929). The CI retention deadline is 2027-01-09 09:18 UTC; regenerate from the exact pinned source/verified workflow if expired.
- Source commit: `173ca41bc588e7af231d1af5c4f9bb972e7069b9`; device platform iPhoneOS, arm64, SDK 26.5, minimum OS 16.4.
- Device archive SHA-256: `ec57893c5d330953099ec47768280f2f6c7b9d4d1fb60dd3f0d60ebf2ab535b5`.
- Lab-only IPA SHA-256: `a7e6f75cdbb1ac83f255db0e8f6883b3d10859e2f071be9d11bb38ec293fc968`. Independently downloaded, verified ZIP integrity, staging identity, native target and absence of provisioning, and regenerated byte-for-byte from the confirmed archive.
- This is an unsigned staging IPA; it is not installable on the owner's iPhone and must not be sent to Apple for review. A vendor must confirm that it accepts this exact unsigned IPA and can perform authorized re-signing before any upload. No vendor account or payment, external app upload, or physical-device execution has been performed. The final iOS bilingual simulator test remains in progress in run 51925992302 at the time of this snapshot.
