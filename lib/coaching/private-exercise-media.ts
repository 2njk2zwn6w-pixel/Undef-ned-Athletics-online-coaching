/** Private exercise media keys, never downloaded or inferred from a user's text. */
export const PRIVATE_EXERCISE_MEDIA = {
  "push-up": "v1/push-up.mp4",
  "chest-dips": "v1/chest-dips.mp4",
} as const;

export const PRIVATE_EXERCISE_MEDIA_BUCKET = "ua-private-exercise-media";
export type PrivateExerciseMediaId = keyof typeof PRIVATE_EXERCISE_MEDIA;
export function isPrivateExerciseMediaId(value: unknown): value is PrivateExerciseMediaId {
  return value === "push-up" || value === "chest-dips";
}

export function privateExerciseMediaPath(id: unknown, allowed: readonly PrivateExerciseMediaId[], coachImageExists: boolean) {
  return !coachImageExists && isPrivateExerciseMediaId(id) && allowed.includes(id)
    ? "/api/private-exercise-media/" + id
    : undefined;
}

export function noStoreMediaResponse(status: number): Response {
  return new Response(null, {status, headers: {"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"}});
}

export function checkedVideoRange(value: string | null): string | null {
  // Single byte range only; no multipart handling, and never forward arbitrary headers.
  if (!value || !/^bytes=(?:\d{1,15}-\d{0,15}|-\d{1,15})$/.test(value)) return null;
  return value;
}

/** Stream the authenticated provider response, copying only media headers. */
export function privateMediaResponse(upstream: Response, requestedRange: string | null): Response {
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Type": "video/mp4",
  });
  if ([401,403,404].includes(upstream.status)) return noStoreMediaResponse(404);
  const contentRange = upstream.headers.get("content-range") ?? "";
  if (upstream.status === 416) {
    if (/^bytes \*\/\d+$/.test(contentRange)) headers.set("Content-Range", contentRange);
    return new Response(null,{status:416,headers});
  }
  const encoding = upstream.headers.get("content-encoding");
  if (upstream.status !== (requestedRange ? 206 : 200) || !upstream.body || (encoding && encoding !== "identity") ||
      !/^video\/mp4(?:\s*;|\s*$)/i.test(upstream.headers.get("content-type") ?? "")) {
    return noStoreMediaResponse(502);
  }
  if (requestedRange) {
    if (!/^bytes \d+-\d+\/\d+$/.test(contentRange)) return noStoreMediaResponse(502);
    headers.set("Content-Range",contentRange);
    headers.set("Accept-Ranges","bytes");
  } else if (upstream.headers.get("accept-ranges") === "bytes") {
    headers.set("Accept-Ranges","bytes");
  }
  const len = upstream.headers.get("content-length") ?? "";
  if (/^\d+$/.test(len)) headers.set("Content-Length",len);
  return new Response(upstream.body,{status:upstream.status,headers});
}
