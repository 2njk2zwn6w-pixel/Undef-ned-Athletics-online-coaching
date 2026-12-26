# UNDEFINED COACHING — staging device evidence (2026-12-26)

Scope: test-only. This is a status snapshot, not a production release approval or physical-device attestation.

## Candidate identity

- Exact binary source commit: `173ca41bc588e7af231d1af5c4f9bb972e7069b9`.
- Build workflow run: [51915780386](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51915780386).
- Staging package/bundle ID: `com.undefinedathletics.coaching.staging`.
- APK SHA-256: `56cbd2ae4f99511833caabc86762c783ef65c36398a2211e905cb60bbc04ae2a`.
- AAB SHA-256: `db39e16ea1608129752891cf7a86f6bae883fb46a7c49602599340516b499b91`.
- iOS simulator archive SHA-256: `8f8afe746ebf447a692911a3091ac427a30bfc0c1a86b779a605c3eb37f0767d`.

## Automated evidence

| Check | Status | Run/job |
|---|---|---|
| APK/AAB native ELF and ZIP page alignment, artifact identity, iOS permission/manifest inventory | PASS | [51918996230 / 160521515681](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51918996230/job/160521515681) |
| Android 15 / 4 KiB bilingual UI regression | PASS | [51920581585 / 160526615325](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51920581585/job/160526615325) |
| Android 16 / 4 KiB bilingual UI regression | PASS | [51920581585 / 160526615558](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51920581585/job/160526615558) |
| Android 15 / actual 16 KiB emulator, full bilingual regression and system-server stability | PASS | [51921104259 / 160528279345](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51921104259/job/160528279345) |
| iOS 26.5 simulator microphone unavailable/denied and typed fallback | PASS individual case | [51918996230 / 160527576463](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51918996230/job/160527576463) |
| iOS 26.5 simulator bilingual search/favorites/timer/restart | Earlier launch timeout; targeted recheck pending at snapshot | [51925131087](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51925131087) |
| Physical-device report validation rule unit tests (synthetic inputs only) | PASS | [51921010045](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51921010045) |

All three successful Android jobs verified 680 catalog records, exact exercise identity, English search and favorites commands, timer ticking from 58 to 53 seconds, completion at zero, reset to 01:00, microphone denial/unavailable fallback, language/favorite persistence after restart, and natural Turkish typed command search. Android 16 KiB evidence records `getconf PAGE_SIZE=16384`. The stable run preserved the system-server PID; exit records reflect intentional app force-stop/restart and WebView sandbox self-exit, not an application crash. The earlier failed 16 KiB run recorded system-server death and an app LOW_MEMORY exit; that evidence is not erased or relabeled.

The iOS microphone case passed in an overall failed job; the bilingual case timed out in XCTest launch before assertions. The focused recheck compiles the harness before cold-launching the same exact archive and attaches to the running app, then verifies timer completion and application restart. No app binary has been changed to obtain a QA pass.

## Not yet certified

- Physical handset live speech in Turkish/English and physical-device acceptance checklist.
- Final signed production AAB/IPA, developer accounts, support contact and final privacy/store declarations.
- Owner approval for production rollout.

Production branch remained at `9a699b3c87618de392a21c83300cb4f1f450b721` when compared for this snapshot. No production data, member plans or histories were modified during these QA changes.

## Verified physical-target build and lab package (2026-12-26)

- Native iPhoneOS arm64 compilation passed on both Apple Silicon and Intel macOS runners: [51925478630](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51925478630) and [51925992302](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51925992302/job/160544036571).
- Private lab-only IPA and device archive: [artifact 17904265929](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51925992302/artifacts/17904265929). The CI retention deadline is 2027-01-09 09:18 UTC; regenerate from the exact pinned source/verified workflow if expired.
- Source commit: `173ca41bc588e7af231d1af5c4f9bb972e7069b9`; device platform iPhoneOS, arm64, SDK 26.5, minimum OS 16.4.
- Device archive SHA-256: `ec57893c5d330953099ec47768280f2f6c7b9d4d1fb60dd3f0d60ebf2ab535b5`.
- Lab-only IPA SHA-256: `a7e6f75cdbb1ac83f255db0e8f6883b3d10859e2f071be9d11bb38ec293fc968`. Independently downloaded, verified ZIP integrity, staging identity, native target and absence of provisioning, and regenerated byte-for-byte from the confirmed archive.
- This is an unsigned staging IPA; it is not installable on the owner's iPhone and must not be sent to Apple for review. A vendor must confirm that it accepts this exact unsigned IPA and can perform authorized re-signing before any upload. No vendor account or payment, external app upload, or physical-device execution has been performed. The final iOS bilingual simulator test remains in progress in run 51925992302 at the time of this snapshot.
