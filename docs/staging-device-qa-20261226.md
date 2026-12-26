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
