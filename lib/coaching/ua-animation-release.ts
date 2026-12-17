import catalogData from "./ua-animation-catalog.json";
import releaseData from "./ua-animation-release.json";
import { completeUAAnimationRelease, type UAAnimationCatalogEntry } from "./ua-animation-gate";
export type { UAAnimationAsset } from "./ua-animation-gate";
export const UA_ANIMATION_CATALOG: readonly UAAnimationCatalogEntry[] = catalogData;
export const UA_ANIMATION_ASSETS = completeUAAnimationRelease(releaseData, UA_ANIMATION_CATALOG, process.env.NEXT_PUBLIC_UA_PHOTO_PREVIEW === "1");
export const UA_ANIMATIONS_ENABLED = UA_ANIMATION_ASSETS.size === 512;
