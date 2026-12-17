export type UAAnimationCatalogEntry = {
  id: string; name: string; category: string; muscles: string; equipment: string;
  aliases: readonly string[]; environment: string; motionReference: string;
};
export type UAAnimationAsset = {
  id: string; src: string; poster: string; sha256: string;
  width: number; height: number; duration: number;
  formChecked: boolean; styleChecked: boolean; technicalChecked: boolean; posterSha256: string; preview?: boolean;
};
export const UA_ANIMATION_VERSION = "ua-photo-v29";
const PREFIX = "/exercises/animations/" + UA_ANIMATION_VERSION + "/";
const HEX = /^[a-f0-9]{64}$/;

export function completeUAAnimationRelease(input: unknown, catalog: readonly UAAnimationCatalogEntry[], allowPreview = false): Map<string, UAAnimationAsset> {
  const empty = new Map<string, UAAnimationAsset>();
  if (!input || typeof input !== "object") return empty;
  const release = input as { version?: string; complete?: boolean; mode?: string; assets?: unknown[] };
  if (release.version !== UA_ANIMATION_VERSION || release.complete !== true || !Array.isArray(release.assets) ||
      catalog.length !== 512 || release.assets.length !== catalog.length) return empty;
  const preview = release.mode === "technical_preview";
  if (preview && !allowPreview) return empty;
  if (release.mode !== undefined && !preview && release.mode !== "reviewed") return empty;
  const names = new Set(catalog.map(row => row.id));
  if (names.size !== 512) return empty;
  const result = new Map<string, UAAnimationAsset>();
  const digests = new Set<string>();
  for (const raw of release.assets) {
    if (!raw || typeof raw !== "object") return empty;
    const a = raw as UAAnimationAsset;
    if (!names.has(a.id) || result.has(a.id) || !HEX.test(a.sha256) || !HEX.test(a.posterSha256) || a.technicalChecked !== true || digests.has(a.sha256) ||
        a.src !== PREFIX + a.id + ".mp4" || a.poster !== PREFIX + a.id + ".webp" ||
        a.width !== 886 || a.height !== 886 || !Number.isFinite(a.duration) || a.duration < 3 || a.duration > 10 ||
        (!preview && (a.formChecked !== true || a.styleChecked !== true))) return empty;
    result.set(a.id, { ...a, preview });
    digests.add(a.sha256);
  }
  return result;
}
