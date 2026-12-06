-- Individual coaching prices. One catalog per active coach, isolated from other coaches.
CREATE TABLE IF NOT EXISTS public.ua_coach_package_prices(
 coach_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 plan_code text NOT NULL CHECK(plan_code IN ('month1','month3','month6','month12')),
 coaching_level text NOT NULL CHECK(coaching_level IN ('standard','advanced')),
 amount_try integer NOT NULL CHECK(amount_try BETWEEN 500 AND 1000000),
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(coach_id,plan_code,coaching_level)
);
ALTER TABLE public.ua_coach_package_prices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ua_coach_package_prices FROM PUBLIC,anon,authenticated;

-- The application never gets write access to a price table; all modifications go through validated RPC.
CREATE OR REPLACE FUNCTION public.ua_set_coach_package_price(p_plan text,p_level text,p_amount integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
BEGIN
 IF (SELECT auth.uid()) IS NULL OR NOT EXISTS(
  SELECT 1 FROM public.profiles WHERE id=(SELECT auth.uid()) AND role='coach' AND status='active'
 ) THEN RAISE EXCEPTION 'Paket fiyatlarını sadece aktif koçlar değiştirebilir.'; END IF;
 IF p_plan NOT IN('month1','month3','month6','month12') OR p_level NOT IN('standard','advanced')
    OR p_amount IS NULL OR p_amount NOT BETWEEN 500 AND 1000000
 THEN RAISE EXCEPTION 'Paket için geçerli bir fiyat gir (500-1.000.000 TL).'; END IF;
 INSERT INTO public.ua_coach_package_prices(coach_id,plan_code,coaching_level,amount_try)
 VALUES((SELECT auth.uid()),p_plan,p_level,p_amount)
 ON CONFLICT(coach_id,plan_code,coaching_level) DO UPDATE
 SET amount_try=excluded.amount_try,updated_at=now();
END $fn$;

-- Only the owner or coaches assigned to the signed-in athlete may be read.
-- An unassigned athlete may view founder's catalog before the first purchase.
CREATE OR REPLACE FUNCTION public.ua_coach_price_catalog(p_coach uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE actor uuid:=(SELECT auth.uid()); chosen uuid; founder uuid; linked_count integer; result jsonb;
BEGIN
 IF actor IS NULL THEN RAISE EXCEPTION 'Oturum açman gerekiyor.'; END IF;
 IF EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=actor AND p.role='coach' AND p.status='active') THEN
  chosen:=actor;
  IF p_coach IS NOT NULL AND p_coach<>actor THEN RAISE EXCEPTION 'Başka koçun fiyatlarına erişim yok.'; END IF;
 ELSIF EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=actor AND p.role='athlete' AND p.status='active') THEN
  SELECT count(*) INTO linked_count FROM public.athlete_coaches ac WHERE ac.athlete_id=actor;
  IF linked_count>0 THEN
   IF p_coach IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.athlete_coaches ac WHERE ac.athlete_id=actor AND ac.coach_id=p_coach)
   THEN RAISE EXCEPTION 'Sadece bağlı olduğun koçun paketlerini görebilirsin.'; END IF;
   SELECT ac.coach_id INTO chosen FROM public.athlete_coaches ac
   WHERE ac.athlete_id=actor AND (p_coach IS NULL OR ac.coach_id=p_coach)
   ORDER BY ac.coach_id LIMIT 1;
  ELSE
   SELECT o.user_id INTO founder FROM internal.ua_coach_invite_owner o LIMIT 1;
   chosen:=founder;
   IF p_coach IS NOT NULL AND p_coach<>chosen THEN RAISE EXCEPTION 'Koçuna ait olmayan paketler görüntülenemez.'; END IF;
  END IF;
 ELSE RAISE EXCEPTION 'Hesap etkin değil.'; END IF;
 IF chosen IS NULL OR NOT EXISTS(
   SELECT 1 FROM public.profiles p WHERE p.id=chosen AND p.role='coach' AND p.status='active'
 ) THEN RAISE EXCEPTION 'Koç aktif değil.'; END IF;
 SELECT jsonb_build_object('coach_id',chosen,'coach_name',
  coalesce(nullif(btrim(coach.full_name),''),'Undefined Athletics Koçu'),'prices',
  jsonb_agg(jsonb_build_object('plan_code',v.plan_code,'coaching_level',v.coaching_level,
   'amount_try',coalesce(cp.amount_try,v.default_price)) ORDER BY v.months,v.coaching_level))
 INTO result
 FROM (VALUES
  ('month1',1,'standard',3000),('month1',1,'advanced',4500),
  ('month3',3,'standard',8500),('month3',3,'advanced',12000),
  ('month6',6,'standard',15000),('month6',6,'advanced',22000),
  ('month12',12,'standard',25000),('month12',12,'advanced',38000)
 ) AS v(plan_code,months,coaching_level,default_price)
 LEFT JOIN public.ua_coach_package_prices cp
   ON cp.coach_id=chosen AND cp.plan_code=v.plan_code AND cp.coaching_level=v.coaching_level
 JOIN public.profiles coach ON coach.id=chosen
 GROUP BY coach.full_name;
 RETURN result;
END $fn$;

-- Old static-price constraints conflict with coach-specific prices.
ALTER TABLE public.ua_student_coaching_requests DROP CONSTRAINT IF EXISTS ua_personal_coaching_tier_price;
ALTER TABLE public.ua_student_coaching_requests DROP CONSTRAINT IF EXISTS ua_student_coaching_requests_amount_try_check;
ALTER TABLE public.ua_student_coaching_requests
 ADD CONSTRAINT ua_student_coaching_amount_positive CHECK(amount_try BETWEEN 500 AND 1000000);
-- Previous 5-argument entry point bypassed pricing levels; disable it for authenticated clients.
REVOKE EXECUTE ON FUNCTION public.ua_request_student_coaching(text,text,text,text,text) FROM PUBLIC,anon,authenticated;
DROP FUNCTION IF EXISTS public.ua_request_student_coaching_level(text,text,text,text,text,text);

CREATE OR REPLACE FUNCTION public.ua_request_student_coaching_level(
 p_plan text,p_level text,p_name text,p_phone text,p_experience text,p_goal text,p_coach uuid DEFAULT NULL
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE actor uuid:=(SELECT auth.uid()); chosen uuid; founder uuid; linked_count int; price int; months int;
 nm text; phone text; target text; request_id uuid;
BEGIN
 IF actor IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=actor AND p.role='athlete' AND p.status='active')
 THEN RAISE EXCEPTION 'Başvuru için aktif bir öğrenci hesabıyla giriş yap.'; END IF;
 IF p_level NOT IN ('standard','advanced') OR p_level IS NULL THEN RAISE EXCEPTION 'Koçluk seviyesini seç.'; END IF;
 months:=case p_plan when 'month1' then 1 when 'month3' then 3 when 'month6' then 6 when 'month12' then 12 else null end;
 IF months IS NULL THEN RAISE EXCEPTION 'Geçersiz koçluk paketi.'; END IF;
 SELECT count(*) INTO linked_count FROM public.athlete_coaches ac WHERE ac.athlete_id=actor;
 IF linked_count>0 THEN
  IF p_coach IS NOT NULL AND NOT EXISTS(
   SELECT 1 FROM public.athlete_coaches ac WHERE ac.athlete_id=actor AND ac.coach_id=p_coach)
  THEN RAISE EXCEPTION 'Bu koça bağlı değilsin.'; END IF;
  SELECT ac.coach_id INTO chosen FROM public.athlete_coaches ac
  WHERE ac.athlete_id=actor AND (p_coach IS NULL OR ac.coach_id=p_coach)
  ORDER BY ac.coach_id LIMIT 1;
 ELSE
  SELECT o.user_id INTO founder FROM internal.ua_coach_invite_owner o LIMIT 1;
  chosen:=founder;
  IF p_coach IS NOT NULL AND p_coach<>chosen THEN RAISE EXCEPTION 'Bu koç için davetin yok.'; END IF;
 END IF;
 IF chosen IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=chosen AND p.role='coach' AND p.status='active')
 THEN RAISE EXCEPTION 'Aktif koç bulunamadı.'; END IF;
 SELECT cp.amount_try INTO price FROM public.ua_coach_package_prices cp
 WHERE cp.coach_id=chosen AND cp.plan_code=p_plan AND cp.coaching_level=p_level;
 IF price IS NULL THEN
 price:=case
  when p_level='standard' and p_plan='month1' then 3000
  when p_level='standard' and p_plan='month3' then 8500
  when p_level='standard' and p_plan='month6' then 15000
  when p_level='standard' and p_plan='month12' then 25000
  when p_level='advanced' and p_plan='month1' then 4500
  when p_level='advanced' and p_plan='month3' then 12000
  when p_level='advanced' and p_plan='month6' then 22000
  when p_level='advanced' and p_plan='month12' then 38000 end;
 END IF;
 nm:=btrim(coalesce(p_name,''));phone:=regexp_replace(coalesce(p_phone,''),'[^0-9]','','g');
 target:=btrim(coalesce(p_goal,''));
 IF char_length(nm) NOT BETWEEN 2 AND 100 THEN RAISE EXCEPTION 'Ad soyad 2-100 karakter olmalı.'; END IF;
 IF char_length(phone) NOT BETWEEN 10 AND 15 THEN RAISE EXCEPTION 'WhatsApp numaranı ülke koduyla gir.'; END IF;
 IF p_experience NOT IN ('beginner','intermediate','advanced') OR p_experience IS NULL
 THEN RAISE EXCEPTION 'Antrenman seviyeni seç.'; END IF;
 IF char_length(target) NOT BETWEEN 5 AND 500 THEN RAISE EXCEPTION 'Hedefin 5-500 karakter arasında olmalı.'; END IF;
 INSERT INTO public.ua_student_coaching_requests(
   athlete_id,coach_id,plan_code,coaching_level,duration_months,amount_try,
   applicant_name,whatsapp_phone,training_experience,goal
 ) VALUES(actor,chosen,p_plan,p_level,months,price,nm,phone,p_experience,target)
 ON CONFLICT(athlete_id) WHERE status='pending' DO UPDATE SET
  coach_id=excluded.coach_id,plan_code=excluded.plan_code,
  coaching_level=excluded.coaching_level,duration_months=excluded.duration_months,
  amount_try=excluded.amount_try,applicant_name=excluded.applicant_name,
  whatsapp_phone=excluded.whatsapp_phone,training_experience=excluded.training_experience,
  goal=excluded.goal,created_at=now()
 RETURNING id INTO request_id;
 RETURN request_id;
END $fn$;

CREATE OR REPLACE FUNCTION public.ua_admin_student_coaching_queue()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE result jsonb;
BEGIN
 IF (SELECT auth.uid()) IS NULL OR NOT EXISTS(
  SELECT 1 FROM public.profiles p WHERE p.id=(SELECT auth.uid()) AND p.role='coach' AND p.status='active'
 ) THEN RAISE EXCEPTION 'Aktif koç hesabı gerekli.'; END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC),'[]'::jsonb) INTO result
 FROM (
  SELECT r.id,r.athlete_id,r.coach_id,r.applicant_name,r.whatsapp_phone,r.plan_code,
   r.coaching_level,r.duration_months,r.amount_try,r.training_experience,r.goal,
   r.status,r.created_at,r.reviewed_at,p.email,e.plan_code as current_plan,
   e.coaching_level as current_level,e.ends_at as current_ends_at
  FROM public.ua_student_coaching_requests r
  JOIN public.profiles p ON p.id=r.athlete_id
  LEFT JOIN public.ua_student_coaching_enrollments e ON e.athlete_id=r.athlete_id
  WHERE r.coach_id=(SELECT auth.uid()) ORDER BY r.created_at DESC LIMIT 100
 ) x;
 RETURN result;
END $fn$;

CREATE OR REPLACE FUNCTION public.ua_admin_review_student_coaching(p_request uuid,p_approve boolean)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE rec public.ua_student_coaching_requests%rowtype;
 previous_start timestamptz; previous_end timestamptz; new_start timestamptz; new_end timestamptz;
BEGIN
 IF (SELECT auth.uid()) IS NULL OR NOT EXISTS(
  SELECT 1 FROM public.profiles p WHERE p.id=(SELECT auth.uid()) AND p.role='coach' AND p.status='active'
 ) THEN RAISE EXCEPTION 'Ödemeyi sadece aktif koç onaylayabilir.'; END IF;
 SELECT * INTO rec FROM public.ua_student_coaching_requests
 WHERE id=p_request AND coach_id=(SELECT auth.uid()) FOR UPDATE;
 IF rec.id IS NULL OR rec.status<>'pending' THEN RAISE EXCEPTION 'Bekleyen başvuru bulunamadı.'; END IF;
 IF p_approve THEN
  IF NOT EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=rec.athlete_id AND p.role='athlete' AND p.status='active')
  THEN RAISE EXCEPTION 'Öğrenci aktif değil.'; END IF;
  IF EXISTS(SELECT 1 FROM public.athlete_coaches ac WHERE ac.athlete_id=rec.athlete_id AND ac.coach_id<>rec.coach_id)
  THEN RAISE EXCEPTION 'Öğrenci başka bir koçla da bağlı; onay verilmedi.'; END IF;
  INSERT INTO public.athlete_coaches(coach_id,athlete_id) VALUES(rec.coach_id,rec.athlete_id)
  ON CONFLICT(coach_id,athlete_id) DO NOTHING;
  SELECT e.started_at,e.ends_at INTO previous_start,previous_end
  FROM public.ua_student_coaching_enrollments e WHERE e.athlete_id=rec.athlete_id FOR UPDATE;
  new_start:=case when previous_end>now() then previous_start else now() end;
  new_end:=greatest(now(),coalesce(previous_end,now()))+make_interval(months=>rec.duration_months);
  INSERT INTO public.ua_student_coaching_enrollments(
    athlete_id,coach_id,plan_code,coaching_level,started_at,ends_at,last_request_id
  ) VALUES(rec.athlete_id,rec.coach_id,rec.plan_code,rec.coaching_level,new_start,new_end,rec.id)
  ON CONFLICT(athlete_id) DO UPDATE SET
   plan_code=excluded.plan_code,coaching_level=excluded.coaching_level,
   coach_id=excluded.coach_id,started_at=excluded.started_at,
   ends_at=excluded.ends_at,last_request_id=excluded.last_request_id,updated_at=now();
 END IF;
 UPDATE public.ua_student_coaching_requests SET
  status=case when p_approve then 'approved' else 'rejected' end,
  reviewed_at=now(),reviewed_by=(SELECT auth.uid()) WHERE id=rec.id;
 INSERT INTO public.notifications(user_id,actor_id,type,title,body,link_tab)
 VALUES(rec.athlete_id,(SELECT auth.uid()),'student_coaching',
  case when p_approve then 'Online koçluk paketin aktif!' else 'Koçluk başvurun değerlendirildi' end,
  case when p_approve then 'Undefined Athletics '||rec.duration_months||' aylık online koçluk paketin açıldı.'
  else 'Başvurun onaylanmadı. Detaylar için WhatsApp üzerinden iletişime geçebilirsin.' end,
  'coaching');
 RETURN case when p_approve then 'approved' else 'rejected' end;
END $fn$;

REVOKE ALL ON FUNCTION public.ua_set_coach_package_price(text,text,integer) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.ua_coach_price_catalog(uuid) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.ua_request_student_coaching_level(text,text,text,text,text,text,uuid) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.ua_admin_student_coaching_queue() FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.ua_admin_review_student_coaching(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ua_set_coach_package_price(text,text,integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ua_coach_price_catalog(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ua_request_student_coaching_level(text,text,text,text,text,text,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ua_admin_student_coaching_queue() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ua_admin_review_student_coaching(uuid,boolean) TO authenticated;