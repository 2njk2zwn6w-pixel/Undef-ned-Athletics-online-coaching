-- Only the existing platform owner may invite additional coaches.
-- Tokens are hashed, single use, expire after seven days and cannot elevate anyone to platform admin.
CREATE TABLE IF NOT EXISTS internal.ua_coach_access_invites (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[a-f0-9]{64}$'),
 created_by uuid NOT NULL REFERENCES public.profiles(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL DEFAULT (now()+interval '7 days'),
 redeemed_at timestamptz,
 redeemed_by uuid REFERENCES public.profiles(id),
 revoked_at timestamptz
);
ALTER TABLE internal.ua_coach_access_invites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON internal.ua_coach_access_invites FROM PUBLIC,anon,authenticated;

-- Freeze the initial owner as the only account allowed to create or revoke coach invites.
CREATE TABLE IF NOT EXISTS internal.ua_coach_invite_owner (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id)
);
REVOKE ALL ON internal.ua_coach_invite_owner FROM PUBLIC,anon,authenticated;
ALTER TABLE internal.ua_coach_invite_owner ENABLE ROW LEVEL SECURITY;
INSERT INTO internal.ua_coach_invite_owner(singleton,user_id)
SELECT true,a.user_id FROM internal.ua_platform_admins a
JOIN public.profiles p ON p.id=a.user_id AND p.role='coach' AND p.status='active'
ORDER BY a.user_id LIMIT 1 ON CONFLICT(singleton) DO NOTHING;

CREATE OR REPLACE FUNCTION public.ua_can_invite_coaches()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $fn$
 SELECT (SELECT auth.uid()) IS NOT NULL
 AND EXISTS(SELECT 1 FROM internal.ua_coach_invite_owner a
 JOIN public.profiles p ON p.id=a.user_id AND p.role='coach' AND p.status='active'
 WHERE a.user_id=(SELECT auth.uid()));
$fn$;

CREATE OR REPLACE FUNCTION public.ua_create_coach_access_invite()
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE actor uuid:=(SELECT auth.uid()); secret text;
BEGIN
 IF NOT public.ua_can_invite_coaches() THEN RAISE EXCEPTION 'Yalnızca platform sahibi koç daveti oluşturabilir'; END IF;
 IF (SELECT count(*) FROM public.profiles WHERE role='coach' AND status='active')>=3
 THEN RAISE EXCEPTION 'Üç koç sınırına ulaşıldı'; END IF;
 IF (SELECT count(*) FROM internal.ua_coach_access_invites
  WHERE created_by=actor AND redeemed_at IS NULL AND revoked_at IS NULL AND expires_at>clock_timestamp())>=5
 THEN RAISE EXCEPTION 'En fazla beş açık koç daveti olabilir'; END IF;
 secret:=encode(extensions.gen_random_bytes(24),'hex');
 INSERT INTO internal.ua_coach_access_invites(token_hash,created_by)
 VALUES(encode(extensions.digest(decode(secret,'hex'),'sha256'),'hex'),actor);
 RETURN secret;
END $fn$;

CREATE OR REPLACE FUNCTION public.ua_preview_coach_access_invite(p_token text)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE hashed text; owner_name text;
BEGIN
 IF (SELECT auth.uid()) IS NULL THEN RAISE EXCEPTION 'Giriş gerekli'; END IF;
 IF lower(coalesce(p_token,'')) !~ '^[0-9a-f]{48}$' THEN RAISE EXCEPTION 'Davet geçersiz'; END IF;
 hashed:=encode(extensions.digest(decode(lower(p_token),'hex'),'sha256'),'hex');
 SELECT coalesce(nullif(btrim(p.full_name),''),'Undefined Athletics')
 INTO owner_name FROM internal.ua_coach_access_invites i JOIN public.profiles p ON p.id=i.created_by
 JOIN internal.ua_coach_invite_owner a ON a.user_id=p.id
 WHERE i.token_hash=hashed AND i.redeemed_at IS NULL AND i.revoked_at IS NULL
 AND i.expires_at>clock_timestamp() AND p.role='coach' AND p.status='active';
 IF owner_name IS NULL THEN RAISE EXCEPTION 'Davet kullanılmış, iptal edilmiş veya süresi dolmuş'; END IF;
 RETURN owner_name;
END $fn$;

CREATE OR REPLACE FUNCTION public.ua_accept_coach_access_invite(p_token text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE actor uuid:=(SELECT auth.uid()); row_invite record; inserted integer;
BEGIN
 IF actor IS NULL THEN RAISE EXCEPTION 'Giriş gerekli'; END IF;
 IF lower(coalesce(p_token,'')) !~ '^[0-9a-f]{48}$' THEN RAISE EXCEPTION 'Davet geçersiz'; END IF;
 -- Prevent two concurrent redemptions from exceeding the owner-set three-coach cap.
 PERFORM pg_catalog.pg_advisory_xact_lock(3902026,3);
 SELECT i.id,i.created_by INTO row_invite
 FROM internal.ua_coach_access_invites i
 WHERE i.token_hash=encode(extensions.digest(decode(lower(p_token),'hex'),'sha256'),'hex')
   AND i.redeemed_at IS NULL AND i.revoked_at IS NULL AND i.expires_at>clock_timestamp()
 FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Davet kullanılmış veya geçersiz'; END IF;
 IF row_invite.created_by=actor OR NOT EXISTS(
  SELECT 1 FROM internal.ua_coach_invite_owner a JOIN public.profiles p ON p.id=a.user_id
  WHERE a.user_id=row_invite.created_by AND p.role='coach' AND p.status='active')
 THEN RAISE EXCEPTION 'Davet yetkili bir koça ait değil'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=actor AND role='athlete' AND status='active')
 THEN RAISE EXCEPTION 'Yeni bir aktif sporcu hesabıyla katıl'; END IF;
 IF EXISTS(SELECT 1 FROM public.athlete_coaches WHERE athlete_id=actor)
 THEN RAISE EXCEPTION 'Mevcut koç bağlantısı olan hesap dönüştürülemez'; END IF;
 IF (SELECT count(*) FROM public.profiles WHERE role='coach' AND status='active')>=3
 THEN RAISE EXCEPTION 'Üç koç sınırına ulaşıldı'; END IF;
 -- The existing profile role-guard only permits a server-authorized self-promotion.
 INSERT INTO internal.ua_trial_role_permits(user_id) VALUES(actor) ON CONFLICT DO NOTHING;
 UPDATE public.profiles SET role='coach',updated_at=now() WHERE id=actor AND role='athlete';
 IF NOT FOUND THEN RAISE EXCEPTION 'Koç hesabı açılamadı'; END IF;
 DELETE FROM internal.ua_trial_role_permits WHERE user_id=actor;
 UPDATE internal.ua_coach_access_invites SET redeemed_at=clock_timestamp(),redeemed_by=actor WHERE id=row_invite.id;
 RETURN jsonb_build_object('success',true,'role','coach');
END $fn$;

CREATE OR REPLACE FUNCTION public.ua_list_coach_access_invites()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE result jsonb;
BEGIN
 IF NOT public.ua_can_invite_coaches() THEN RAISE EXCEPTION 'Yalnızca platform sahibi'; END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',i.id,'created_at',i.created_at,
 'expires_at',i.expires_at,'redeemed_at',i.redeemed_at,'revoked_at',i.revoked_at)
 ORDER BY i.created_at DESC),'[]'::jsonb) INTO result
 FROM (SELECT * FROM internal.ua_coach_access_invites
  WHERE created_by=(SELECT auth.uid()) ORDER BY created_at DESC LIMIT 30) i;
 RETURN result;
END $fn$;

CREATE OR REPLACE FUNCTION public.ua_revoke_coach_access_invite(p_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
BEGIN
 IF NOT public.ua_can_invite_coaches() THEN RAISE EXCEPTION 'Yalnızca platform sahibi'; END IF;
 UPDATE internal.ua_coach_access_invites SET revoked_at=clock_timestamp()
 WHERE id=p_id AND created_by=(SELECT auth.uid()) AND revoked_at IS NULL AND redeemed_at IS NULL;
 RETURN FOUND;
END $fn$;
REVOKE ALL ON FUNCTION public.ua_can_invite_coaches() FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.ua_create_coach_access_invite() FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.ua_preview_coach_access_invite(text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.ua_accept_coach_access_invite(text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.ua_list_coach_access_invites() FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.ua_revoke_coach_access_invite(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ua_can_invite_coaches() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ua_create_coach_access_invite() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ua_preview_coach_access_invite(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ua_accept_coach_access_invite(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ua_list_coach_access_invites() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ua_revoke_coach_access_invite(uuid) TO authenticated;