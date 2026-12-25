# Coach Exercise Studio — web/PWA + future native client

## Scope
Staging only. 680 licensed Talktofit names and all animation assets remain unchanged. Program saving still uses the existing authenticated coaching API and existing plan schema.

## Workflow
- Desktop: search/filter on the left, ordered draft queue or optional 3D on the right. Arrow keys navigate search results, Enter selects, Ctrl/Cmd+Enter applies a valid batch.
- Mobile/PWA: full-screen picker with a touch-friendly browse/review flow. The 3D player is optional; it is not needed to select an exercise.
- Batch targets apply only to the newly selected exercises. Existing program records, notes, links and identifiers are preserved. An unused default empty row can be filled once instead of leaving a blank blocking save.
- Program editor: exercise cards start compact unless missing required information; individual and all-card expansion are available. Final save still validates the entire training draft.

## Portable domain contract
`lib/coaching/exercise-draft.ts` contains the shared target payload, validation, slot calculation, clean placeholder detection, and append operation. It takes a catalog-name resolver and ID factory; it does not depend on a browser, React, storage, Supabase, or the rendering framework. `talktofit-search.ts` and the catalog data can be reused via an equivalent catalog import in native clients. Catalog IDs/names must stay stable.

For a native iOS/Android client:
1. Reuse the same domain types and pure draft helpers. Port the screen controls to native components.
2. Use platform storage/account sync for favorites/recent choices; currently the PWA stores only public exercise IDs locally on each device.
3. Reuse the existing authenticated coaching backend and enforce the same server-side access rules.
4. Adapt the WebGL player to a native-compatible rendering surface or a restricted embedded web view. Verify loading/cache behavior and memory on physical iOS and Android devices.
5. Test a full browse → select → review → targets → save → athlete display flow before store packaging.

No app-store binary or native SDK is added by this staging feature. The existing 3D cache and user data boundaries are unchanged.
