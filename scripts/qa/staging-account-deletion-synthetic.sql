-- Staging-only synthetic DELETE behavior test; all writes rolled back within
-- a PL/pgSQL subtransaction. Never run in production or with actual member IDs.
DO $qa$
DECLARE
  c uuid:='532e9a4d-2ae4-4027-963a-3787cc4a06b9';
  a uuid:='26661d33-088d-4f34-b91e-63fdb192226b';
  b uuid:='298582ed-c0fd-4cf8-b2ba-b9f813f8123c';
  pa uuid; pb uuid; sa uuid; sb uuid; sb_set uuid;
  before_b jsonb; after_b jsonb; rejected boolean:=false;
BEGIN
  IF EXISTS(SELECT 1 FROM auth.users WHERE id IN(c,a,b)) OR EXISTS(SELECT 1 FROM public.profiles WHERE id IN(c,a,b)) THEN
    RAISE EXCEPTION 'Synthetic fixture ID collision; abort';
  END IF;
  BEGIN
    INSERT INTO auth.users(id,email,aud,role,raw_user_meta_data,raw_app_meta_data,created_at,updated_at)
    VALUES(c,'ua-qa-coach-532e9a4d@example.invalid','authenticated','authenticated','{"full_name":"Synthetic QA coach"}','{}',now(),now()),
          (a,'ua-qa-target-26661d33@example.invalid','authenticated','authenticated','{"full_name":"Synthetic QA target"}','{}',now(),now()),
          (b,'ua-qa-protected-298582ed@example.invalid','authenticated','authenticated','{"full_name":"Synthetic QA protected"}','{}',now(),now());
    IF (SELECT count(*) FROM public.profiles WHERE id IN(c,a,b))<>3 THEN RAISE EXCEPTION 'Profile fixture failed'; END IF;
    UPDATE public.profiles SET role='coach' WHERE id=c;
    INSERT INTO public.training_plans(coach_id,athlete_id,title,plan_data) VALUES(c,a,'QA target plan','{}') RETURNING id INTO pa;
    INSERT INTO public.training_plans(coach_id,athlete_id,title,plan_data) VALUES(c,b,'QA protected plan','{}') RETURNING id INTO pb;
    PERFORM set_config('request.jwt.claim.sub',a::text,true);
    INSERT INTO public.workout_sessions(athlete_id,plan_id,day_id,day_name,program_title,planned_sets)
      VALUES(a,pa,'qa-day','QA day','QA target plan',1) RETURNING id INTO sa;
    INSERT INTO public.workout_sets(session_id,athlete_id,exercise_id,exercise_name,set_index,weight_kg,reps,completed)
      VALUES(sa,a,'qa-squat','QA squat',0,10,5,false);
    PERFORM set_config('request.jwt.claim.sub',b::text,true);
    INSERT INTO public.workout_sessions(athlete_id,plan_id,day_id,day_name,program_title,planned_sets)
      VALUES(b,pb,'qa-day','QA day','QA protected plan',1) RETURNING id INTO sb;
    INSERT INTO public.workout_sets(session_id,athlete_id,exercise_id,exercise_name,set_index,weight_kg,reps,completed)
      VALUES(sb,b,'qa-squat','QA squat',0,12,6,false) RETURNING id INTO sb_set;
    PERFORM set_config('request.jwt.claim.sub','',true);
    INSERT INTO public.ua_account_deletion_requests(user_id) VALUES(a);
    SELECT jsonb_build_object('plan',(SELECT to_jsonb(p) FROM public.training_plans p WHERE id=pb),'session',(SELECT to_jsonb(s) FROM public.workout_sessions s WHERE id=sb),'set',(SELECT to_jsonb(s) FROM public.workout_sets s WHERE id=sb_set)) INTO before_b;
    IF before_b->'plan' IS NULL OR before_b->'session' IS NULL OR before_b->'set' IS NULL THEN RAISE EXCEPTION 'Protected fixture incomplete'; END IF;
    -- Direct coach deletion must be blocked by another athlete's recorded workout.
    BEGIN
      DELETE FROM auth.users WHERE id=c AND email='ua-qa-coach-532e9a4d@example.invalid';
    EXCEPTION WHEN foreign_key_violation THEN rejected:=true;
    END;
    IF NOT rejected THEN RAISE EXCEPTION 'Coach deletion unexpectedly allowed'; END IF;
    -- Emulate the *database portion only* of target-only deletion, ordering
    -- sessions before plans due to RESTRICT. No storage/auth API is used.
    DELETE FROM public.workout_sessions WHERE athlete_id=a AND id=sa AND plan_id=pa;
    DELETE FROM auth.users WHERE id=a AND email='ua-qa-target-26661d33@example.invalid';
    IF EXISTS(SELECT 1 FROM auth.users WHERE id=a) OR EXISTS(SELECT 1 FROM public.profiles WHERE id=a)
       OR EXISTS(SELECT 1 FROM public.training_plans WHERE id=pa)
       OR EXISTS(SELECT 1 FROM public.workout_sets WHERE athlete_id=a)
       OR EXISTS(SELECT 1 FROM public.ua_account_deletion_requests WHERE user_id=a) THEN
      RAISE EXCEPTION 'Synthetic target cleanup incomplete';
    END IF;
    SELECT jsonb_build_object('plan',(SELECT to_jsonb(p) FROM public.training_plans p WHERE id=pb),'session',(SELECT to_jsonb(s) FROM public.workout_sessions s WHERE id=sb),'set',(SELECT to_jsonb(s) FROM public.workout_sets s WHERE id=sb_set)) INTO after_b;
    IF before_b IS DISTINCT FROM after_b OR NOT EXISTS(SELECT 1 FROM auth.users WHERE id=b) THEN RAISE EXCEPTION 'Protected synthetic athlete data changed'; END IF;
    RAISE EXCEPTION USING ERRCODE='ZX001', MESSAGE='UA_QA_ROLLBACK_SUCCESS';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN
    IF SQLERRM<>'UA_QA_ROLLBACK_SUCCESS' THEN RAISE; END IF;
  END;
END
$qa$;
SELECT 'synthetic_transaction_rolled_back' AS result,
  (SELECT count(*) FROM auth.users WHERE id IN('532e9a4d-2ae4-4027-963a-3787cc4a06b9','26661d33-088d-4f34-b91e-63fdb192226b','298582ed-c0fd-4cf8-b2ba-b9f813f8123c')) AS remaining_auth,
  (SELECT count(*) FROM public.profiles WHERE id IN('532e9a4d-2ae4-4027-963a-3787cc4a06b9','26661d33-088d-4f34-b91e-63fdb192226b','298582ed-c0fd-4cf8-b2ba-b9f813f8123c')) AS remaining_profiles,
  (SELECT count(*) FROM public.training_plans WHERE athlete_id IN('26661d33-088d-4f34-b91e-63fdb192226b','298582ed-c0fd-4cf8-b2ba-b9f813f8123c')) AS remaining_plans,
  (SELECT count(*) FROM public.workout_sessions WHERE athlete_id IN('26661d33-088d-4f34-b91e-63fdb192226b','298582ed-c0fd-4cf8-b2ba-b9f813f8123c')) AS remaining_sessions,
  (SELECT count(*) FROM public.workout_sets WHERE athlete_id IN('26661d33-088d-4f34-b91e-63fdb192226b','298582ed-c0fd-4cf8-b2ba-b9f813f8123c')) AS remaining_sets;