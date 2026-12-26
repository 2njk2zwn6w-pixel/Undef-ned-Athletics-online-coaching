# UNDEFINED COACHING — distribution gate

This is a technical handoff for the staging-only candidate, not a submission or approval.

## Current separation

- Existing production web deployment and member records remain untouched.
- All native packages from the staging workflow are intentionally non-store artifacts, with package ID `com.undefinedathletics.coaching.staging`.
- Android staging APK/AAB and iOS simulator archive are test artifacts. Do not submit them.
- No Apple Developer or Google Play Console company account has been opened; the publisher name **UNDEFINED COACHING** is a draft. A verified support email is not yet available.

## Exact candidate checkpoint (2026-12-26)

Candidate application source: `0d5fb689f13da4d402a4f46ab5b9d199f089ec0a` (not the subsequent documentation-only commits). See [physical phone handoff](physical-phone-handoff.md) for private artifact references and runtime evidence.

| Gate | Observed result |
|---|---|
| Local mobile unit regression and TS typecheck | 25/25 pass, typecheck pass. Compared Git blob IDs for the tested source, config, native plugin and test files against the pinned source; refreshed four stale local files in a separate QA copy. Existing installed dependencies used. |
| Store preflight, physical-evidence, and iOS lab packaging negative/positive fixtures | 5 + 9 + 11 = 25/25 pass; compared QA scripts against current staging blob IDs. Synthetic fixture results do not establish release or physical-device readiness. |
| Actual verified staging APK/AAB packaging | Android 16 KiB ELF and APK ZIP alignment pass for arm64-v8a and x86_64; AAB PAGE_ALIGNMENT_16K pass. APK SHA-256 `1f8bf61b0da1ebd734370a630666dd53ca519d17b6cd6d1b86927587bfe8ba64`; AAB SHA-256 `1697a6f897334d5aa1005ac854c6a658109fe528f33470a7261bc05305f20a81`. |
| Accidental store submission control on actual staging artifacts | Both actual staging AAB and unsigned lab-only IPA rejected by preflight; blank physical test reports rejected. Expected failures, not release passes. |
| Android runtime | 4 KiB Android 15/16 passed; ARM 16 KiB backcompat Robo passed (5m12s, 98 actions, crawl timed out at 5m1s); alternate API 36 ARM Robo passed (device ID `MediumPhone_ps16k.arm`, 5m09s, 119 actions / 47 screens; crawl timed out at 4m59s; staging install and no fatal/SIGTRAP/staging ANR log matches). Guest settings not independently inspected. x86 16 KiB native WebView crash remains unresolved. |
| iOS | Latest simulator build and two UI cases passed; unsigned iPhoneOS ARM64 compile and lab packaging passed. No installable signed iPhone package yet. |
| Hands-on acceptance | Open, 13 cases per platform; live TR/EN microphone, noise, notifications, photo/network and synthetic access isolation still need observed test results. |
| Distribution / accounts | Blocked on company publisher, verified support address, final policy/data forms, approved signing, and store account enrollment. No paid action authorized or performed. |

Release decision: **NO-GO for store submission or signed closed beta** until outstanding gates are verified. Dedicated staging Android APK may be used for authorized hands-on QA. No production deployment, member data access or migration performed by these checks.

## Required before release

1. Complete the QA runs for the exact tested mobile artifact and the current TR/EN web candidate. Validate real-device microphone recognition in Turkish and English, notification behavior, photo permissions, poor network/offline use and restart persistence with synthetic QA accounts.
2. Confirm final company publisher name, support contact, account-deletion flow, applicable privacy disclosures and store data safety declarations (including speech processing and health/fitness data). The draft manifest is not an approval or legal review.
3. Confirm the production application identifiers, approved HTTPS production origin and signing certificate fingerprints. Create a dedicated, separate production build configuration only after authorization. Do not reuse staging IDs, keys, or test endpoints.
4. Prepare device-signed App Store IPA and Play upload-signed AAB through the account owners' approved signing process. Never commit private keys or credentials. Validate with `qa/store-candidate-preflight.py` and the official store tooling.
5. Run final signed production-candidate tests using controlled accounts, verify backend access isolation and regression checks before release. No changes to live programs or exercise IDs are authorized by QA alone.
6. Complete store listings, screenshot sizes, review access instructions, support URLs, and submission review. Release only after owner approval.

## Fail-closed package verification

The preflight requires explicit identifiers, an independently verified SHA-256 signing certificate fingerprint, and approved production origin. Android also requires the official bundletool JAR. It rejects staging AABs, simulation-only iOS packages and production candidates with mismatched identities, test origin, invalid signatures, or unexpected permissions. Android packaging alignment is audited separately from 16 KiB device execution. iOS signatures must be verified on macOS.

Run rejection-gate tests without accounts or signing secrets:

`python3 qa/test-store-candidate-preflight.py`

See [physical-device QA](physical-device-qa.md) for the manual real-device checklist and report-completeness gate. A successful preflight is not App Store or Google Play approval. It does not establish real microphone recognition or final privacy/legal compliance.
