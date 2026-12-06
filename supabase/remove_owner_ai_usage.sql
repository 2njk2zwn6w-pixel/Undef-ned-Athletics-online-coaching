-- Remove only the retired owner AI usage tracker and RPC.
-- Coach invitation owner authorization and all coaching/Raid features remain untouched.
DROP FUNCTION IF EXISTS public.ua_owner_ai_claim();
DROP TABLE IF EXISTS internal.ua_owner_ai_usage;
