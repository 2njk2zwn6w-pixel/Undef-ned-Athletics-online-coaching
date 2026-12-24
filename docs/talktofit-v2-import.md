# Licensed 3D exercise library (isolated import)

Upstream: https://github.com/cihataykas/talktofit-3d-exercises
Pinned revision: `f28f0b3bc43bdb826dd366a48aceba1b00261d20`

This branch is an assets-only import; no existing exercise records, programs, database migrations, or production routes are changed. It preserves original English names, IDs, animation clips and body variants. The workflow verifies the original catalog, 680 unique exercise IDs, 1,360 male/female clips, and the complete 2,984-file data directory. The source is not a video library; these are live-rendered 3D motion assets.

Paths:
- `public/exercises/talktofit-v2/`: original catalog and binary data plus MIT notice.
- `vendor/talktofit-v2/`: original movement code, web player, format documentation, and license after import.

The upstream MIT copyright and permission notice must be kept; the gym3d equipment has its own MIT notice in the data directory. No upstream logo is imported. This branch is not deployed or merged; a separate application integration and device QA are needed before use.
