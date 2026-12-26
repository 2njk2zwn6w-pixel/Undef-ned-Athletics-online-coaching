# Physical-device acceptance — UNDEFINED COACHING

This checklist is **not executed evidence**. Simulator/emulator results and successful builds do not demonstrate live speech recognition. No production member data, real accounts, recorded speech, serial numbers, or credentials should enter QA evidence. Use synthetic QA accounts and non-sensitive test photos only.

## Candidate and devices
- Record the full source commit, SHA-256 of the exact distribution artifact used (APK or AAB / device IPA), installation method or internal distribution build reference, operating system version, and device model. For Play-generated split APKs, retain the internal-track build reference that links the installed app to the source AAB.
- Required: physical Android 16 handset and a supported physical iPhone on current iOS. Recommended: additional Android 15 device, older supported iPhone, and a 16 KiB Android device if available. Run on both Turkish and English.
- Android staging can use the staging APK. The current iOS simulator archive cannot be installed on an iPhone; a device-signed staging build is required. Never submit staging artifacts to the stores.
- After company accounts, signing, and production candidate authorization, repeat on the final signed candidate. Do not reuse a staging report for a release build.
- Do not log into the live application or connect to live members during staging checks.

## Required cases (13 per platform)

| Case ID | Action and acceptance criteria |
|---|---|
| language_tr_en_persistence | Switch TR/EN in native and web panels; check date/units, labels, forms, errors, navigation; restart and confirm language preserved. |
| catalog_offline_search_favorites | Offline, search original exercise identity and Turkish/English muscle names; toggle favorite; restart and verify it persists; clear filters and confirm 680 items. Animations require connectivity unless separately cached. |
| speech_tr_live | On a real microphone, speak “Bench press hareketini bul” and “60 saniye başlat”; verify transcription, review step, then correct results. Try quiet and normal gym noise. |
| speech_en_live | Speak “Search for Barbell Squat” and “Start 60 seconds”; verify transcription, review and exact results. Try quiet and normal gym noise. |
| speech_permission_denied | On fresh install deny microphone and, on iOS, speech permission; no crash; typed fallback remains usable. Grant via settings and retest. |
| speech_cancel_background | Start recognition then cancel/close or background the app; the OS microphone indicator clears, no stale transcription or action on reopening. Verify the listening session ends after approximately 10 seconds once recognition starts. |
| speech_review_before_execute | Confirm no navigation/action before pressing Run command, including rejected destructive or external-navigation commands; no member records changed. |
| speech_unsupported_fallback | Disable connectivity and attempt on-device recognition; if the locale/device lacks support, explicitly explain unavailability and allow typing. Test on a device/configuration without supported local recognition; never enable a network recognition fallback. |
| rest_notification_locked | With notification permission granted, enable rest alert and lock the phone. Confirm completion alert once, and none after reset. With permission denied, no crash or misleading notification state. |
| rest_timer_background_reset | Run 60 seconds, background and reopen; compare against actual elapsed time, reset, then restart; no duplicate notifications. |
| network_recovery | Toggle Wi-Fi/mobile network off/on during web use; offline tools remain usable, retry recovers the staging panel, no duplicate writes. |
| synthetic_coach_member_access | Use two separate synthetic roles; confirm legitimate access, isolation between unrelated users, and no duplicate form saves or leakage. |
| photo_permissions | Deny/grant camera/photo access on staging, verify denied fallback and synthetic upload/view/delete flow; confirm unrelated users cannot access files. |

## Record and review
Use `qa/physical-device-report.template.json` as a blank copy for each handset; replace every placeholder with actual results. Record status as pass, fail, or blocked. An unsupported locale/device is not a pass for live speech. Use non-sensitive local QA evidence IDs; do not include spoken audio, device serials, personal identifiers, real member content or credentials in reports. A screenshot can demonstrate a UI response but cannot prove actual microphone recognition; the reviewer must witness or independently verify the action.

For one Android and one iOS report from the same candidate source:
```sh
python3 qa/physical-device-evidence.py \
  --android-report /private/qa/android.json --ios-report /private/qa/ios.json \
  --android-sha256 APPROVED_ANDROID_ARTIFACT_SHA256 \
  --ios-sha256 APPROVED_IOS_ARTIFACT_SHA256 --source-commit APPROVED_FULL_COMMIT
```

The script checks report completeness, exact candidate identity and explicit passes; it does not independently verify that a device is physical or evidence is authentic. Human review remains mandatory. This is separate from official signature/preflight checks and store review. Do not mark physical QA complete without actual devices and reviewed evidence.
