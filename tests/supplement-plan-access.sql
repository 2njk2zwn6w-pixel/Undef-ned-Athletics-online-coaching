-- Isolated staging transaction: one existing staging pair and one synthetic outsider. No fixture persists, no email sent.
begin;
create temporary table supplement_test_context on commit drop as select ac.coach_id,ac.athlete_id,gen_random_uuid() outsider_id,gen_random_uuid() item_id from public.athlete_coaches ac join public.profiles c on c.id=ac.coach_id and c.role='coach' and coalesce(c.status,'active')='active' join public.profiles a on a.id=ac.athlete_id and a.role='athlete' and coalesce(a.status,'active')='active' limit 1;
grant select on supplement_test_context to authenticated;
insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
select u,'authenticated','authenticated','supplement-fixture-'||u||'@example.invalid','{}'::jsonb,'{"full_name":"Supplement QA"}'::jsonb,now(),now()
from supplement_test_context cross join lateral (values(outsider_id)) as users(u);
select set_config('request.jwt.claim.sub',coach_id::text,true),set_config('request.jwt.claim.role','authenticated',true),set_config('request.jwt.claims',jsonb_build_object('sub',coach_id,'role','authenticated')::text,true) from supplement_test_context;
set local role authenticated;
do $$
declare c record; blocked boolean:=false; n integer;
begin
 select * into strict c from supplement_test_context;
 insert into public.supplement_plan_items(id,coach_id,athlete_id,name,usage_text,timing) values(c.item_id,c.coach_id,c.athlete_id,'Synthetic item','Synthetic usage','Synthetic timing');
 update public.supplement_plan_items set notes='Fixture' where id=c.item_id;
 get diagnostics n=row_count; if n<>1 then raise exception 'coach update failed';end if;
 begin insert into public.supplement_plan_items(coach_id,athlete_id,name,usage_text,timing) values(c.coach_id,c.outsider_id,'Fake','Fake','Fake'); exception when insufficient_privilege then blocked:=true;end;
 if not blocked then raise exception 'coach wrote to outsider';end if;
 blocked:=false;
 begin insert into public.supplement_plan_checks(item_id,athlete_id) values(c.item_id,c.athlete_id);exception when insufficient_privilege then blocked:=true;end;
 if not blocked then raise exception 'coach forged check';end if;
end $$;
reset role;
select set_config('request.jwt.claim.sub',athlete_id::text,true),set_config('request.jwt.claim.role','authenticated',true),set_config('request.jwt.claims',jsonb_build_object('sub',athlete_id,'role','authenticated')::text,true) from supplement_test_context;
set local role authenticated;
do $$
declare c record; blocked boolean:=false;n integer;
begin
 select * into strict c from supplement_test_context;
 if (select count(*) from public.supplement_plan_items where id=c.item_id)<>1 then raise exception 'athlete cannot see own plan';end if;
 update public.supplement_plan_items set notes='Forged' where id=c.item_id;
 get diagnostics n=row_count;if n<>0 then raise exception 'athlete edited coach plan';end if;
 insert into public.supplement_plan_checks(item_id,athlete_id) values(c.item_id,c.athlete_id);
 if (select count(*) from public.supplement_plan_checks where item_id=c.item_id)<>1 then raise exception 'athlete check missing';end if;
 begin insert into public.supplement_plan_checks(item_id,athlete_id,check_date) values(c.item_id,c.athlete_id,current_date-10);exception when insufficient_privilege then blocked:=true;end;
 if not blocked then raise exception 'athlete inserted old check';end if;
 delete from public.supplement_plan_checks where item_id=c.item_id;get diagnostics n=row_count;if n<>1 then raise exception 'undo failed';end if;
 insert into public.supplement_plan_checks(item_id,athlete_id) values(c.item_id,c.athlete_id);
end $$;
reset role;
select set_config('request.jwt.claim.sub',outsider_id::text,true),set_config('request.jwt.claim.role','authenticated',true),set_config('request.jwt.claims',jsonb_build_object('sub',outsider_id,'role','authenticated')::text,true) from supplement_test_context;
set local role authenticated;
do $$
declare c record;blocked boolean:=false;
begin
 select * into strict c from supplement_test_context;
 if (select count(*) from public.supplement_plan_items where id=c.item_id)<>0 then raise exception 'outsider reads plan';end if;
 if (select count(*) from public.supplement_plan_checks where item_id=c.item_id)<>0 then raise exception 'outsider reads check';end if;
 begin insert into public.supplement_plan_checks(item_id,athlete_id) values(c.item_id,c.outsider_id);exception when insufficient_privilege then blocked:=true;end;
 if not blocked then raise exception 'outsider forged check';end if;
end $$;
reset role;
select set_config('request.jwt.claim.sub',coach_id::text,true),set_config('request.jwt.claim.role','authenticated',true),set_config('request.jwt.claims',jsonb_build_object('sub',coach_id,'role','authenticated')::text,true) from supplement_test_context;
set local role authenticated;
do $$
declare c record;
begin
 select * into strict c from supplement_test_context;
 if (select count(*) from public.supplement_plan_checks where item_id=c.item_id)<>1 then raise exception 'coach cannot view check';end if;
 update public.supplement_plan_items set is_active=false where id=c.item_id;
end $$;
reset role;
select set_config('request.jwt.claim.sub',athlete_id::text,true),set_config('request.jwt.claim.role','authenticated',true),set_config('request.jwt.claims',jsonb_build_object('sub',athlete_id,'role','authenticated')::text,true) from supplement_test_context;
set local role authenticated;
do $$
declare c record;blocked boolean:=false;
begin
 select * into strict c from supplement_test_context;
 delete from public.supplement_plan_checks where item_id=c.item_id;
 begin insert into public.supplement_plan_checks(item_id,athlete_id) values(c.item_id,c.athlete_id);exception when insufficient_privilege then blocked:=true;end;
 if not blocked then raise exception 'archived item accepted check';end if;
end $$;
reset role;
select 'PASS: linked coach write, athlete read/mark/undo, unauthorized write/read, date, archive and coach accountability' as result;
rollback;
