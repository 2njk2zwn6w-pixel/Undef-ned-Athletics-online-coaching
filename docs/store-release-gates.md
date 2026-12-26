# UNDEFINED COACHING — distribution gate

This is a technical handoff for the staging-only candidate, not a submission or approval.

## Current separation

- Existing production web deployment and member records remain untouched.
- All native packages from the staging workflow are intentionally non-store artifacts, with package ID `com.undefinedathletics.coaching.staging`.
- Android staging APK/AAB and iOS simulator archive are test artifacts. Do not submit them.
- No Apple Developer or Google Play Console company account has been opened; the publisher name **UNDEFINED COACHING** is a draft. A verified support email is not yet available.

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
