-- Staging only. Synthetic requests and users are rolled back in an inner transaction.
DO $qa$
DECLARE
 a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); n integer; checks integer := 0;
BEGIN
 BEGIN
  INSERT INTO auth.users(id,email,aud,role,raw_user_meta_data,raw_app_meta_data,created_at,updated_at)
  VALUES(a,'qa-'||a||'@example.invalid','authenticated','authenticated','{"full_name":"Synthetic QA A"}','{}',now(),now()),
        (b,'qa-'||b||'@example.invalid','authenticated','authenticated','{"full_name":"Synthetic QA B"}','{}',now(),now());
  PERFORM set_config('request.jwt.claim.sub',a::text,true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  INSERT INTO public.ua_account_deletion_requests(user_id) VALUES(a);
  checks:=checks+1;
  SELECT count(*) INTO n FROM public.ua_account_deletion_requests WHERE user_id=a AND status='pending';
  IF n<>1 THEN RAISE EXCEPTION 'own request not visible'; END IF; checks:=checks+1;
  BEGIN
   INSERT INTO public.ua_account_deletion_requests(user_id) VALUES(b);
   RAISE EXCEPTION 'foreign insert accepted';
  EXCEPTION WHEN insufficient_privilege THEN checks:=checks+1; END;
  BEGIN
   INSERT INTO public.ua_account_deletion_requests(user_id,status) VALUES(a,'completed');
   RAISE EXCEPTION 'status forgery accepted';
  EXCEPTION WHEN insufficient_privilege THEN checks:=checks+1; END;
  BEGIN
   INSERT INTO public.ua_account_deletion_requests(user_id) VALUES(a);
   RAISE EXCEPTION 'duplicate request accepted';
  EXCEPTION WHEN unique_violation THEN checks:=checks+1; END;
  BEGIN
   UPDATE public.ua_account_deletion_requests SET status='completed' WHERE user_id=a;
   RAISE EXCEPTION 'status update accepted';
  EXCEPTION WHEN insufficient_privilege THEN checks:=checks+1; END;
  BEGIN
   DELETE FROM public.ua_account_deletion_requests WHERE user_id=a;
   RAISE EXCEPTION 'request delete accepted';
  EXCEPTION WHEN insufficient_privilege THEN checks:=checks+1; END;
  PERFORM set_config('request.jwt.claim.sub',b::text,true);
  SELECT count(*) INTO n FROM public.ua_account_deletion_requests WHERE user_id IN(a,b);
  IF n<>0 THEN RAISE EXCEPTION 'foreign request leaked'; END IF; checks:=checks+1;
  INSERT INTO public.ua_account_deletion_requests(user_id) VALUES(b);
  SELECT count(*) INTO n FROM public.ua_account_deletion_requests WHERE user_id IN(a,b);
  IF n<>1 THEN RAISE EXCEPTION 'second owner isolation failed'; END IF; checks:=checks+1;
  EXECUTE 'RESET ROLE';
  PERFORM set_config('request.jwt.claim.sub','',true);
  EXECUTE 'SET LOCAL ROLE anon';
  BEGIN
   PERFORM 1 FROM public.ua_account_deletion_requests WHERE user_id IN(a,b);
   RAISE EXCEPTION 'anonymous read accepted';
  EXCEPTION WHEN insufficient_privilege THEN checks:=checks+1; END;
  BEGIN
   INSERT INTO public.ua_account_deletion_requests(user_id) VALUES(a);
   RAISE EXCEPTION 'anonymous insert accepted';
  EXCEPTION WHEN insufficient_privilege THEN checks:=checks+1; END;
  EXECUTE 'RESET ROLE';
  RAISE EXCEPTION USING ERRCODE='UA001',MESSAGE='Rollback synthetic fixtures intentionally';
 EXCEPTION WHEN SQLSTATE 'UA001' THEN NULL;
 END;
 IF checks<>11 THEN RAISE EXCEPTION 'Expected 11 successful assertions, got %',checks; END IF;
 IF EXISTS (SELECT 1 FROM auth.users WHERE id IN(a,b)) OR EXISTS (SELECT 1 FROM public.profiles WHERE id IN(a,b)) OR EXISTS (SELECT 1 FROM public.ua_account_deletion_requests WHERE user_id IN(a,b)) THEN
  RAISE EXCEPTION 'Synthetic fixtures remained';
 END IF;
 PERFORM set_config('ua_qa.deletion_rls_result','PASS: 11 checks; 0 synthetic records remain',true);
END $qa$;
SELECT current_setting('ua_qa.deletion_rls_result',true) AS result;