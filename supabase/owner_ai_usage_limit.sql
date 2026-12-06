-- Server-only owner AI budget guard. No chat content is stored in this table.
CREATE TABLE IF NOT EXISTS internal.ua_owner_ai_usage (
 user_id uuid NOT NULL REFERENCES public.profiles(id),
 usage_date date NOT NULL,
 request_count integer NOT NULL DEFAULT 0 CHECK (request_count BETWEEN 0 AND 60),
 PRIMARY KEY (user_id,usage_date)
);
ALTER TABLE internal.ua_owner_ai_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON internal.ua_owner_ai_usage FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.ua_owner_ai_claim()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE actor uuid:=(SELECT auth.uid()); today date:=(clock_timestamp() AT TIME ZONE 'Europe/Istanbul')::date; n int;
BEGIN
 IF actor IS NULL OR NOT EXISTS (
  SELECT 1 FROM internal.ua_coach_invite_owner o
  JOIN public.profiles p ON p.id=o.user_id AND p.role='coach' AND p.status='active'
  WHERE o.user_id=actor
 ) THEN RETURN false; END IF;
 INSERT INTO internal.ua_owner_ai_usage(user_id,usage_date,request_count) VALUES(actor,today,1)
 ON CONFLICT(user_id,usage_date) DO UPDATE
 SET request_count=internal.ua_owner_ai_usage.request_count+1
 WHERE internal.ua_owner_ai_usage.request_count<30
 RETURNING request_count INTO n;
 RETURN n IS NOT NULL;
END $fn$;
REVOKE ALL ON FUNCTION public.ua_owner_ai_claim() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ua_owner_ai_claim() TO authenticated;
