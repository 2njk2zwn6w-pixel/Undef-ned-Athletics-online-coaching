import {
  PRIVATE_EXERCISE_MEDIA,
  PRIVATE_EXERCISE_MEDIA_BUCKET,
  checkedVideoRange,
  isPrivateExerciseMediaId,
  noStoreMediaResponse,
  privateMediaResponse,
} from "@/lib/coaching/private-exercise-media";
import { getSupabasePublicConfig } from "@/utils/supabase/env";
import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{id: string}> }) {
  const {id} = await params;
  if (process.env.UA_PRIVATE_EXERCISE_MEDIA !== "1" || !isPrivateExerciseMediaId(id)) return noStoreMediaResponse(404);
  try {
    const supabase = await createClient();
    const {data: {user}, error: identityError} = await supabase.auth.getUser();
    if (identityError || !user || user.is_anonymous) return noStoreMediaResponse(401);
    // The database independently requires both an active profile and an explicit active per-asset grant.
    const {data: grant,error: grantError} = await supabase.from("ua_private_exercise_media_grants")
      .select("guide_id").eq("user_id",user.id).eq("guide_id",id).maybeSingle();
    if (grantError || !grant) return noStoreMediaResponse(404);

    const rangeHeader = request.headers.get("range");
    const range = checkedVideoRange(rangeHeader);
    if (rangeHeader !== null && range === null) return noStoreMediaResponse(416);

    // Identity was verified above. Read the scoped access token only to authenticate Storage.
    const {data: {session},error: sessionError} = await supabase.auth.getSession();
    if (sessionError || !session?.access_token || session.user.id !== user.id) return noStoreMediaResponse(401);
    const {url,key} = getSupabasePublicConfig();
    const origin = new URL(url);
    if (origin.protocol !== "https:" || origin.username || origin.password ||
        origin.pathname !== "/" || origin.search || origin.hash) return noStoreMediaResponse(503);
    const path = PRIVATE_EXERCISE_MEDIA[id].split("/").map(encodeURIComponent).join("/");
    const endpoint = new URL("/storage/v1/object/authenticated/" + PRIVATE_EXERCISE_MEDIA_BUCKET + "/" + path,origin);
    const headers = new Headers({apikey:key,Authorization:"Bearer " + session.access_token,"Accept-Encoding":"identity"});
    if (range) headers.set("Range",range);
    const upstream = await fetch(endpoint,{headers,cache:"no-store",redirect:"error",signal:request.signal});
    return privateMediaResponse(upstream,range);
  } catch {
    return noStoreMediaResponse(503);
  }
}
