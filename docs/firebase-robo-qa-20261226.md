# Firebase Test Lab baseline — 2026-12-26

Staging-only source for uploaded APK and unsigned lab IPA: `173ca41bc588e7af231d1af5c4f9bb972e7069b9`. The physical runs do not certify any subsequent build.

- [Pixel 5 / Android 11, English](https://console.firebase.google.com/project/undefined-coaching-qa/testlab/histories/bh.5c93ad3ead8ebb4b/matrices/8245100270727012237/executions/bs.70f1adf7db379372): Robo Passed, 5m 10s; crawl timed out at 4m 58s, 125 actions, 2 activities, 49 screens. Activity map and accessibility screenshots were unavailable from Cloud Storage, so individual affected elements could not be confirmed.
- Accessibility scan: 41 findings (25 warnings, 15 minor, 1 tip): touch targets 27; contrast 5; content labeling 7; implementation 2. A passing Robo status does not waive these.
- [Android 15/16 and 16 KiB matrix](https://console.firebase.google.com/project/undefined-coaching-qa/testlab/histories/bh.5c93ad3ead8ebb4b/matrices/7905365763082973345): pending at snapshot.
- [iOS matrix](https://console.firebase.google.com/project/undefined-coaching-qa/testlab/histories/bh.5c93ad3ead8ebb4b/matrices/5079473883141432333): pending at snapshot; installation of the unsigned lab IPA is not yet verified.

## Source remediation
Native catalog/filter/example chips now use at least 48 dp touch targets. Filter reset and dismissible notice have minimum 48 dp height; notice has an explicit label, role and hint. The language button exposes disabled accessibility state. Two static source regression checks cover native pressable labeling and these target sizes. The changes address independently verified source issues, not all 41 scanner findings. Repeat scanner and targeted device tests with the updated package, and inspect each remaining screen issue. No web backend, production database, exercise record, or signing configuration changes.

The preceding locale-bridge candidate `528bda0d37a56da20d795b36975841140d758563` passed its CI validation job; native build jobs were still underway at snapshot ([run 51937046213](https://github.com/2njk2zwn6w-pixel/Undef-ned-Athletics-online-coaching/actions/runs/51937046213)). Do not mix its results with this revision or the baseline binary.
