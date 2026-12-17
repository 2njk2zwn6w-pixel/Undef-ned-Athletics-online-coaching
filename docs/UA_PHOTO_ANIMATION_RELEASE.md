# UA 512 photo-based animation release

The 512 canonical exercise IDs and English exercise names have been matched one-to-one with the staging catalog and the original UA V26 movement reference IDs. The V26 clips remain movement references, not approved photo-style clips. The approved visual direction is the graphite, realistic muscular athlete, black UA shorts and black/gold equipment from the V27 Cable Lateral Raise test, in square 6-second videos.

This branch deliberately keeps the existing exercise library and assigned exercise names, media and set targets unchanged until the entire new release passes. The two photo-style prototypes are not a complete release or professional technique certification.

## Preparing the actual release

1. Produce original photoreal videos for all 512 canonical IDs in `lib/coaching/ua-animation-catalog.json`, named `EX-0001.mp4` through `EX-0512.mp4`. Do not use lower-quality V26 as a substitute or reuse one clip under multiple names.
2. Review every exercise's technique, equipment, grip, contacts, anatomy, and visual consistency against its exact reference. Produce a JSON review object keyed by EX ID, each entry containing the approved file's `sha256`, `formChecked: true` and `styleChecked: true`. Never mark an unreviewed or failed clip approved.
3. Audit: `python3 scripts/prepare-ua-animation-release.py /path/to/videos /path/to/review.json`.
4. When all 512 are verified, prepare in a clean checkout: `python3 scripts/prepare-ua-animation-release.py /path/to/videos /path/to/review.json --prepare`. Requires ffmpeg/ffprobe.
5. Run `npm run exercises:validate-release`, `npm run typecheck`, `npm test`, and `npm run build`. Test the coach picker and student guide with existing program names, custom media precedence, mobile playback, and error fallback in staging.
6. Only after full staging verification, release the same assets together with the app changes to production. Do not change live student plans or insert unverified video URLs. Keep the old deployment for rollback.

The manifest is disabled on this branch. A valid full manifest switches the picker to the 512 catalog and uses native muted looped video playback on demand; legacy assigned names and coach-added media have fallback paths. The build verifies that every enabled asset and poster is present and the recorded file digest matches.
