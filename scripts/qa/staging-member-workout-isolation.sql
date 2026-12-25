-- Staging only. Synthetic data; no persistent writes.
DO $qa$
DECLARE c uuid:=gen_random_uuid(); a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); pa uuid; pb uuid; sa uuid; sb uuid; n integer; checks integer:=0;
BEGIN
 BEGIN
  INSERT INTO auth.users(id,email,aud,role,raw_user_meta_data,raw_app_meta_data,created_at,updated_at)
  SELECT id,'qa-'||id||'@example.invalid','authenticated','authenticated','{"full_name":"Synthetic QA"}','{}',now(),now() FROM unnest(array[c,a,b]) id;
  UPDATE public.profiles SET role='coach' WHERE id=c;
  INSERT INTO public.ua_coach_subscriptions(coach_id,plan_code,student_limit,ends_at) VALUES(c,'trial',3,now()+interval '1 day');
  INSERT INTO public.athlete_coaches(coach_id,athlete_id) VALUES(c,a),(c,b);
  INSERT INTO public.training_plans(coach_id,athlete_id,title,plan_data) VALUES(c,a,'QA A','{}') RETURNING id INTO pa;
  INSERT INTO public.training_plans(coach_id,athlete_id,title,plan_data) VALUES(c,b,'QA B','{}') RETURNING id INTO pb;
  PERFORM set_config('request.jwt.claim.sub',a::text,true);
  INSERT INTO public.workout_sessions(athlete_id,plan_id,day_id,day_name,program_title,planned_sets) VALUES(a,pa,'qa-day','QA day','QA A',1) RETURNING id INTO sa;
  INSERT INTO public.workout_sets(session_id,athlete_id,exercise_id,exercise_name,set_index,weight_kg,reps,completed) VALUES(sa,a,'qa-squat','QA squat',0,10,5,false);
  PERFORM set_config('request.jwt.claim.sub',b::text,true);
  INSERT INTO public.workout_sessions(athlete_id,plan_id,day_id,day_name,program_title,planned_sets) VALUES(b,pb,'qa-day','QA day','QA B',1) RETURNING id INTO sb;
  INSERT INTO public.workout_sets(session_id,athlete_id,exercise_id,exercise_name,set_index,weight_kg,reps,completed) VALUES(sb,b,'qa-squat','QA squat',0,12,6,false);
  PERFORM set_config('request.jwt.claim.sub',a::text,true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO n FROM public.training_plans WHERE id IN(pa,pb); IF n<>1 THEN RAISE EXCEPTION 'plan read isolation failed'; END IF; checks:=checks+1;
  IF EXISTS(SELECT 1 FROM public.training_plans WHERE id=pb) THEN RAISE EXCEPTION 'foreign plan visible'; END IF; checks:=checks+1;
  SELECT count(*) INTO n FROM public.workout_sessions WHERE id IN(sa,sb); IF n<>1 THEN RAISE EXCEPTION 'session read isolation failed'; END IF; checks:=checks+1;
  IF EXISTS(SELECT 1 FROM public.workout_sessions WHERE id=sb) THEN RAISE EXCEPTION 'foreign session visible'; END IF; checks:=checks+1;
  SELECT count(*) INTO n FROM public.workout_sets WHERE session_id IN(sa,sb); IF n<>1 THEN RAISE EXCEPTION 'set read isolation failed'; END IF; checks:=checks+1;
  IF EXISTS(SELECT 1 FROM public.workout_sets WHERE session_id=sb) THEN RAISE EXCEPTION 'foreign set visible'; END IF; checks:=checks+1;
  BEGIN
   UPDATE public.workout_sets SET weight_kg=999 WHERE session_id=sb;
   GET DIAGNOSTICS n=ROW_COUNT;
   IF n<>0 THEN RAISE EXCEPTION 'foreign set updated'; END IF; checks:=checks+1;
  EXCEPTION WHEN insufficient_privilege THEN checks:=checks+1; END;
  BEGIN
   INSERT INTO public.workout_sets(session_id,athlete_id,exercise_id,exercise_name,set_index,weight_kg,reps,completed) VALUES(sb,a,'qa-squat','QA squat',1,10,5,false);
   RAISE EXCEPTION 'foreign session set injected';
  EXCEPTION WHEN insufficient_privilege THEN checks:=checks+1; WHEN SQLSTATE 'P0001' THEN IF SQLERRM <> 'Bu antrenman tamamlandı veya erişilemiyor.' THEN RAISE; END IF; checks:=checks+1; END;
  BEGIN
   UPDATE public.profiles SET role='coach' WHERE id=a;
   RAISE EXCEPTION 'athlete promoted self';
  EXCEPTION WHEN insufficient_privilege THEN checks:=checks+1; END;
  PERFORM set_config('request.jwt.claim.sub',c::text,true);
  SELECT count(*) INTO n FROM public.training_plans WHERE id IN(pa,pb); IF n<>2 THEN RAISE EXCEPTION 'assigned coach cannot read both plans'; END IF; checks:=checks+1;
  SELECT count(*) INTO n FROM public.workout_sets WHERE session_id IN(sa,sb); IF n<>2 THEN RAISE EXCEPTION 'assigned coach cannot read both sets'; END IF; checks:=checks+1;
  EXECUTE 'RESET ROLE';
  IF NOT EXISTS(SELECT 1 FROM public.workout_sets WHERE session_id=sb AND weight_kg=12 AND reps=6) THEN RAISE EXCEPTION 'protected historical values changed'; END IF; checks:=checks+1;
  RAISE EXCEPTION USING ERRCODE='UA002',MESSAGE='Rollback synthetic fixtures intentionally';
 EXCEPTION WHEN SQLSTATE 'UA002' THEN NULL;
 END;
 IF checks<>12 THEN RAISE EXCEPTION 'Expected 12 assertions, got %',checks; END IF;
 IF EXISTS(SELECT 1 FROM auth.users WHERE id IN(c,a,b)) OR EXISTS(SELECT 1 FROM public.profiles WHERE id IN(c,a,b)) OR EXISTS(SELECT 1 FROM public.training_plans WHERE id IN(pa,pb)) OR EXISTS(SELECT 1 FROM public.workout_sessions WHERE id IN(sa,sb)) OR EXISTS(SELECT 1 FROM public.workout_sets WHERE session_id IN(sa,sb)) OR EXISTS(SELECT 1 FROM public.ua_coach_subscriptions WHERE coach_id=c) OR EXISTS(SELECT 1 FROM public.athlete_coaches WHERE coach_id=c) THEN RAISE EXCEPTION 'Synthetic fixtures remained'; END IF;
 PERFORM set_config('ua_qa.member_isolation','PASS: 12 checks; 0 synthetic records remain',true);
END $qa$;
SELECT current_setting('ua_qa.member_isolation',true) AS result;