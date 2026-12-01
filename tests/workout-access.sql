-- Run as one transaction after supabase/v2_workspace.sql.
-- Fixtures use new, transaction-only athlete accounts so real active workouts
-- and real training plans are never edited. No email/auth API is invoked.
begin;

create temporary table v2_workout_context on commit drop as
select id as coach_id,
  gen_random_uuid() as athlete_id,
  gen_random_uuid() as outsider_id,
  gen_random_uuid() as plan_id,
  gen_random_uuid() as session_id,
  gen_random_uuid() as next_session_id,
  gen_random_uuid() as set_id,
  gen_random_uuid() as incomplete_set_id
from public.profiles where role = 'coach' order by created_at limit 1;

do $$ begin
  if (select count(*) from v2_workout_context) <> 1 then
    raise exception 'Workout smoke tests require one existing coach.';
  end if;
end $$;

create temporary table v2_workout_results (test text primary key, status text not null) on commit drop;
grant select on v2_workout_context to authenticated;
grant select, insert on v2_workout_results to authenticated;

insert into auth.users(id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select fixture_id, 'authenticated', 'authenticated',
  'v2-workout-smoke-' || fixture_id::text || '@example.invalid', '{}',
  '{"full_name":"V2 workout transaction-only test"}', now(), now()
from v2_workout_context cross join lateral (values(athlete_id),(outsider_id)) actors(fixture_id);

insert into public.profiles(id,email,full_name,role)
select fixture_id, 'v2-workout-smoke-' || fixture_id::text || '@example.invalid', 'V2 workout transaction-only test', 'athlete'
from v2_workout_context cross join lateral (values(athlete_id),(outsider_id)) actors(fixture_id)
on conflict (id) do nothing;

insert into public.athlete_coaches(coach_id,athlete_id)
select coach_id,athlete_id from v2_workout_context;

insert into public.training_plans(id,coach_id,athlete_id,title,plan_data,is_active)
select plan_id,coach_id,athlete_id,'V2 transaction-only workout test',
  '[{"id":"smoke-day","day":"Test day","exercises":[{"id":"smoke-bench","name":"Bench Press","sets":2,"reps":"12","rir":2}]}]'::jsonb,true
from v2_workout_context;

select set_config('request.jwt.claim.sub', athlete_id::text, true),
       set_config('request.jwt.claim.role', 'authenticated', true),
       set_config('request.jwt.claims', jsonb_build_object('sub', athlete_id, 'role', 'authenticated')::text, true)
from v2_workout_context;
set local role authenticated;

do $$
declare ctx record; blocked boolean; affected integer; session_row public.workout_sessions;
begin
  select * into strict ctx from v2_workout_context;

  insert into public.workout_sessions(id,athlete_id,plan_id,day_id,day_name,program_title,day_snapshot,planned_sets,started_at,completed_sets,total_volume)
  values(ctx.session_id,ctx.athlete_id,ctx.plan_id,'smoke-day','Test day','V2 transaction-only workout test',
    '{"id":"smoke-day","day":"Test day","exercises":[{"id":"smoke-bench","name":"Bench Press","sets":2,"reps":"12"}]}',2,
    timestamptz '2000-01-01 00:00:00+00',999,999999);
  select * into strict session_row from public.workout_sessions where id=ctx.session_id;
  if session_row.total_volume<>0 or session_row.completed_sets<>0 or session_row.started_at<>now() then
    raise exception 'FAIL: new session trusted client totals or start time.';
  end if;
  insert into v2_workout_results values ('Athlete creates own session with server-controlled start and empty totals','PASS');

  blocked:=false;
  begin
    insert into public.workout_sessions(athlete_id,plan_id,day_id,day_name,program_title,planned_sets)
    values(ctx.athlete_id,ctx.plan_id,'other-day','Other day','Second active workout',2);
  exception when unique_violation then blocked:=true;
  end;
  if not blocked then raise exception 'FAIL: athlete could create two active sessions.'; end if;
  insert into v2_workout_results values ('Only one active workout per athlete','PASS');

  insert into public.workout_sets(id,session_id,athlete_id,exercise_id,exercise_name,set_index,weight_kg,reps,completed)
  values(ctx.set_id,ctx.session_id,ctx.athlete_id,'smoke-bench','Bench Press',0,80,12,true),
        (ctx.incomplete_set_id,ctx.session_id,ctx.athlete_id,'smoke-bench','Bench Press',1,75,10,false);
  if (select count(*) from public.workout_sets where session_id=ctx.session_id)<>2 then raise exception 'FAIL: athlete cannot read saved own sets.'; end if;
  insert into v2_workout_results values ('Athlete can save and read own individual sets','PASS');

  update public.workout_sets set weight_kg=80,reps=12 where id=ctx.set_id;
  get diagnostics affected=row_count;
  if affected<>1 then raise exception 'FAIL: athlete cannot correct a set during active session.'; end if;
  insert into v2_workout_results values ('Athlete can correct an active workout set','PASS');

  update public.workout_sessions set total_volume=123456,completed_sets=987 where id=ctx.session_id;
  select * into strict session_row from public.workout_sessions where id=ctx.session_id;
  if session_row.total_volume<>960 or session_row.completed_sets<>1 then
    raise exception 'FAIL: volume/count were not derived from completed 80 kg x 12 set.';
  end if;
  insert into v2_workout_results values ('Database derives 80 x 12 = 960 volume and excludes incomplete sets','PASS');

  blocked:=false;
  begin update public.workout_sessions set athlete_id=ctx.outsider_id where id=ctx.session_id;
  exception when insufficient_privilege or raise_exception then blocked:=true; end;
  if not blocked then raise exception 'FAIL: athlete could reassign session ownership.'; end if;
  insert into v2_workout_results values ('Session ownership cannot be reassigned','PASS');

  blocked:=false;
  begin update public.workout_sets set athlete_id=ctx.outsider_id where id=ctx.set_id;
  exception when insufficient_privilege or raise_exception then blocked:=true; end;
  if not blocked then raise exception 'FAIL: athlete could reassign set ownership.'; end if;
  insert into v2_workout_results values ('Set ownership cannot be reassigned','PASS');

  blocked:=false;
  begin update public.workout_sets set exercise_id='different-exercise' where id=ctx.set_id;
  exception when insufficient_privilege or raise_exception then blocked:=true; end;
  if not blocked then raise exception 'FAIL: athlete could change a saved set identity.'; end if;
  insert into v2_workout_results values ('Saved set exercise identity cannot change','PASS');
end $$;
reset role;

select set_config('request.jwt.claim.sub', coach_id::text, true),
       set_config('request.jwt.claims', jsonb_build_object('sub', coach_id, 'role', 'authenticated')::text, true)
from v2_workout_context;
set local role authenticated;

do $$
declare ctx record; affected integer;
begin
  select * into strict ctx from v2_workout_context;
  if (select count(*) from public.workout_sessions where id=ctx.session_id)<>1
     or (select count(*) from public.workout_sets where session_id=ctx.session_id)<>2 then
    raise exception 'FAIL: linked coach cannot read athlete session and sets.';
  end if;
  insert into v2_workout_results values ('Linked coach can read athlete session and sets','PASS');

  update public.workout_sets set weight_kg=1 where id=ctx.set_id;
  get diagnostics affected=row_count;
  if affected<>0 then raise exception 'FAIL: coach could edit athlete set.'; end if;
  update public.workout_sessions set notes='Coach tamper' where id=ctx.session_id;
  get diagnostics affected=row_count;
  if affected<>0 then raise exception 'FAIL: coach could edit athlete workout session.'; end if;
  insert into v2_workout_results values ('Coach has no write access to athlete workout records','PASS');
end $$;
reset role;

select set_config('request.jwt.claim.sub', outsider_id::text, true),
       set_config('request.jwt.claims', jsonb_build_object('sub', outsider_id, 'role', 'authenticated')::text, true)
from v2_workout_context;
set local role authenticated;

do $$
declare ctx record; blocked boolean; affected integer;
begin
  select * into strict ctx from v2_workout_context;
  if exists(select 1 from public.workout_sessions where id=ctx.session_id)
     or exists(select 1 from public.workout_sets where session_id=ctx.session_id) then
    raise exception 'FAIL: outsider can read athlete workouts.';
  end if;
  insert into v2_workout_results values ('Outsider cannot read workout session or sets','PASS');

  update public.workout_sets set weight_kg=1 where id=ctx.set_id;
  get diagnostics affected=row_count;
  if affected<>0 then raise exception 'FAIL: outsider could change another athlete set.'; end if;
  insert into v2_workout_results values ('Outsider cannot update another athlete set','PASS');

  blocked:=false;
  begin
    insert into public.workout_sets(session_id,athlete_id,exercise_id,exercise_name,set_index,weight_kg,reps)
    values(ctx.session_id,ctx.outsider_id,'smoke-bench','Bench Press',2,80,12);
  exception when insufficient_privilege or raise_exception then blocked:=true; end;
  if not blocked then raise exception 'FAIL: outsider could insert a set into someone else session.'; end if;
  insert into v2_workout_results values ('Outsider cannot insert into another athlete session','PASS');

  blocked:=false;
  begin
    insert into public.workout_sessions(athlete_id,plan_id,day_id,day_name,program_title,planned_sets)
    values(ctx.outsider_id,ctx.plan_id,'smoke-day','Test day','Unauthorized plan',2);
  exception when insufficient_privilege or raise_exception then blocked:=true; end;
  if not blocked then raise exception 'FAIL: outsider could start another athlete training plan.'; end if;
  insert into v2_workout_results values ('Outsider cannot start another athlete assigned plan','PASS');
end $$;
reset role;

select set_config('request.jwt.claim.sub', athlete_id::text, true),
       set_config('request.jwt.claims', jsonb_build_object('sub', athlete_id, 'role', 'authenticated')::text, true)
from v2_workout_context;
set local role authenticated;

do $$
declare ctx record; blocked boolean; session_row public.workout_sessions;
begin
  select * into strict ctx from v2_workout_context;
  update public.workout_sessions set completed_at=now()+interval '1 day',total_volume=999999,completed_sets=999 where id=ctx.session_id;
  select * into strict session_row from public.workout_sessions where id=ctx.session_id;
  if session_row.completed_at<>now() or session_row.total_volume<>960 or session_row.completed_sets<>1 then
    raise exception 'FAIL: completion trusted client timestamp or volume.';
  end if;
  insert into v2_workout_results values ('Completion uses server timestamp and computed volume','PASS');

  blocked:=false;
  begin update public.workout_sessions set completed_at=null where id=ctx.session_id;
  exception when insufficient_privilege or raise_exception then blocked:=true; end;
  if not blocked then raise exception 'FAIL: completed session could be reopened.'; end if;
  insert into v2_workout_results values ('Completed session cannot be reopened','PASS');

  blocked:=false;
  begin update public.workout_sets set reps=20 where id=ctx.set_id;
  exception when insufficient_privilege or raise_exception then blocked:=true; end;
  if not blocked then raise exception 'FAIL: completed workout set could be modified.'; end if;
  insert into v2_workout_results values ('Sets cannot be updated after workout completion','PASS');

  blocked:=false;
  begin
    insert into public.workout_sets(session_id,athlete_id,exercise_id,exercise_name,set_index,weight_kg,reps)
    values(ctx.session_id,ctx.athlete_id,'smoke-bench','Bench Press',2,80,12);
  exception when insufficient_privilege or raise_exception then blocked:=true; end;
  if not blocked then raise exception 'FAIL: new set could be added to completed workout.'; end if;
  insert into v2_workout_results values ('Sets cannot be added after workout completion','PASS');

  insert into public.workout_sessions(id,athlete_id,plan_id,day_id,day_name,program_title,planned_sets)
  values(ctx.next_session_id,ctx.athlete_id,ctx.plan_id,'smoke-day','Test day','Next workout',2);
  insert into v2_workout_results values ('A new session can start after prior completion','PASS');

  blocked:=false;
  begin update public.workout_sets set session_id=ctx.next_session_id where id=ctx.set_id;
  exception when insufficient_privilege or raise_exception then blocked:=true; end;
  if not blocked then raise exception 'FAIL: saved set could be moved to a different session.'; end if;
  insert into v2_workout_results values ('Saved set cannot be reassigned to a new session','PASS');
end $$;

reset role;
select set_config('request.jwt.claim.sub','',true),
       set_config('request.jwt.claim.role','',true),
       set_config('request.jwt.claims','{}',true);

select jsonb_build_object('status','PASS','assertions',count(*),'checks',jsonb_agg(test order by test),
  'fixtures','Transaction-only; all changes rolled back by the next statement') as workout_access_verification
from v2_workout_results;

rollback;
