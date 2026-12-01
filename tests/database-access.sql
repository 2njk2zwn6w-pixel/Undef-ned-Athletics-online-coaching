-- Run this entire file in one database session after the V2 migration.
-- All fixtures, including the temporary outsider auth account, are rolled back.
-- Direct SQL auth insertion does not invoke an email or authentication API.
-- No Storage file is uploaded: only transactional metadata is used for RLS checks.
begin;

create temporary table v2_access_context on commit drop as
select ac.coach_id, ac.athlete_id,
  gen_random_uuid() as outsider_id,
  gen_random_uuid() as checkin_id,
  gen_random_uuid() as message_id,
  gen_random_uuid() as photo_id,
  gen_random_uuid() as storage_id,
  ac.athlete_id::text || '/' || gen_random_uuid()::text || '.jpg' as photo_path
from public.athlete_coaches ac
join public.profiles coach on coach.id = ac.coach_id and coach.role = 'coach'
join public.profiles athlete on athlete.id = ac.athlete_id and athlete.role = 'athlete'
order by ac.created_at
limit 1;

do $$
begin
  if (select count(*) from v2_access_context) <> 1 then
    raise exception 'V2 smoke tests require one existing linked coach and athlete.';
  end if;
end $$;

create temporary table v2_access_results (test text primary key, status text not null) on commit drop;
grant select on v2_access_context to authenticated, anon;
grant select, insert on v2_access_results to authenticated, anon;

insert into auth.users (id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select outsider_id, 'authenticated', 'authenticated',
  'v2-transaction-smoke-' || outsider_id::text || '@example.invalid',
  '{}'::jsonb, '{"full_name":"V2 transaction-only test"}'::jsonb, now(), now()
from v2_access_context;

insert into public.profiles (id, email, full_name, role)
select outsider_id, 'v2-transaction-smoke-' || outsider_id::text || '@example.invalid',
  'V2 transaction-only test', 'athlete'
from v2_access_context
on conflict (id) do nothing;

insert into public.check_ins (id, athlete_id, coach_id, check_in_date, body_weight, nutrition_adherence, training_adherence, sleep_hours_avg, status, coach_feedback)
select ctx.checkin_id, ctx.athlete_id, ctx.coach_id,
  (select candidate::date from generate_series(date '1900-01-01', date '1900-12-31', interval '1 day') candidate
    where not exists (select 1 from public.check_ins existing
      where existing.athlete_id = ctx.athlete_id and existing.coach_id = ctx.coach_id and existing.check_in_date = candidate::date)
    order by candidate limit 1),
  80, 8, 8, 7.5, 'pending', ''
from v2_access_context ctx;

insert into public.messages (id, sender_id, receiver_id, body)
select message_id, athlete_id, coach_id, 'V2 transaction-only RLS fixture' from v2_access_context;

insert into public.progress_photos (id, athlete_id, coach_id, angle, storage_path, file_name, mime_type, file_size_bytes)
select photo_id, athlete_id, coach_id, 'front', photo_path, 'v2-transaction-only.jpg', 'image/jpeg', 1 from v2_access_context;

-- Athlete: own writes work; privileged fields and coach read receipts are protected.
select set_config('request.jwt.claim.sub', athlete_id::text, true),
       set_config('request.jwt.claim.role', 'authenticated', true),
       set_config('request.jwt.claims', jsonb_build_object('sub', athlete_id, 'role', 'authenticated')::text, true)
from v2_access_context;
set local role authenticated;

do $$
declare
  ctx record;
  blocked boolean;
  affected integer;
begin
  select * into strict ctx from v2_access_context;

  blocked := false;
  begin
    update public.profiles set role = 'coach' where id = ctx.athlete_id;
  exception when insufficient_privilege or raise_exception then blocked := true;
  end;
  if not blocked then raise exception 'FAIL: athlete could escalate profile role.'; end if;
  insert into v2_access_results values ('Athlete cannot escalate own role', 'PASS');

  blocked := false;
  begin
    update public.check_ins set coach_feedback = 'Forged feedback', status = 'reviewed', reviewed_at = now() where id = ctx.checkin_id;
  exception when insufficient_privilege or raise_exception then blocked := true;
  end;
  if not blocked then raise exception 'FAIL: athlete could forge a coach review.'; end if;
  insert into v2_access_results values ('Athlete cannot forge check-in feedback', 'PASS');

  update public.check_ins set notes = 'Athlete own editable note' where id = ctx.checkin_id;
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'FAIL: athlete could not update own check-in.'; end if;
  insert into v2_access_results values ('Athlete can update own check-in notes', 'PASS');

  insert into public.body_measurements (athlete_id, recorded_by, body_weight_kg, waist_cm, coach_evaluation_note)
  values (ctx.athlete_id, ctx.athlete_id, 80, 85, null);
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'FAIL: athlete could not save own measurement.'; end if;
  insert into v2_access_results values ('Athlete can insert own measurement', 'PASS');

  update public.messages set read_at = now() where id = ctx.message_id;
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'FAIL: message sender could mark receiver read state.'; end if;
  insert into v2_access_results values ('Sender cannot mark recipient read state', 'PASS');

  insert into storage.objects (id, bucket_id, name)
  values (ctx.storage_id, 'progress-photos', ctx.photo_path);
  if (select count(*) from storage.objects where id = ctx.storage_id) <> 1 then
    raise exception 'FAIL: athlete cannot access own private photo metadata.';
  end if;
  insert into v2_access_results values ('Athlete can insert and read own private photo metadata', 'PASS');
end $$;

reset role;

-- Coach: reviewing and read receipts work, but athlete-submitted data is immutable.
select set_config('request.jwt.claim.sub', coach_id::text, true),
       set_config('request.jwt.claim.role', 'authenticated', true),
       set_config('request.jwt.claims', jsonb_build_object('sub', coach_id, 'role', 'authenticated')::text, true)
from v2_access_context;
set local role authenticated;

do $$
declare
  ctx record;
  blocked boolean;
  affected integer;
begin
  select * into strict ctx from v2_access_context;

  blocked := false;
  begin
    update public.check_ins set body_weight = 95 where id = ctx.checkin_id;
  exception when insufficient_privilege or raise_exception then blocked := true;
  end;
  if not blocked then raise exception 'FAIL: coach could tamper with athlete check-in weight.'; end if;
  insert into v2_access_results values ('Coach cannot alter athlete check-in measurements', 'PASS');

  update public.check_ins set coach_feedback = 'Transaction-only valid review', status = 'reviewed', reviewed_at = now()
  where id = ctx.checkin_id;
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'FAIL: assigned coach could not review check-in.'; end if;
  insert into v2_access_results values ('Assigned coach can save check-in review', 'PASS');

  blocked := false;
  begin
    update public.messages set body = 'Changed message content' where id = ctx.message_id;
  exception when insufficient_privilege or raise_exception then blocked := true;
  end;
  if not blocked then raise exception 'FAIL: message recipient could change message content.'; end if;
  insert into v2_access_results values ('Recipient cannot mutate message content', 'PASS');

  update public.messages set read_at = now() where id = ctx.message_id;
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'FAIL: message recipient could not mark read.'; end if;
  insert into v2_access_results values ('Recipient can mark message as read', 'PASS');

  if (select count(*) from public.progress_photos where id = ctx.photo_id) <> 1
     or (select count(*) from storage.objects where id = ctx.storage_id) <> 1 then
    raise exception 'FAIL: assigned coach cannot access athlete private photo.';
  end if;
  insert into v2_access_results values ('Assigned coach can read athlete private photo metadata', 'PASS');
end $$;

reset role;

-- Unrelated account: no cross-user reads, messages, check-ins or photo writes.
select set_config('request.jwt.claim.sub', outsider_id::text, true),
       set_config('request.jwt.claim.role', 'authenticated', true),
       set_config('request.jwt.claims', jsonb_build_object('sub', outsider_id, 'role', 'authenticated')::text, true)
from v2_access_context;
set local role authenticated;

do $$
declare
  ctx record;
  blocked boolean;
begin
  select * into strict ctx from v2_access_context;

  if exists (select 1 from public.messages where id = ctx.message_id) then
    raise exception 'FAIL: outsider can read another pair conversation.';
  end if;
  if exists (select 1 from public.check_ins where id = ctx.checkin_id) then
    raise exception 'FAIL: outsider can read another athlete check-in.';
  end if;
  if exists (select 1 from public.body_measurements where athlete_id = ctx.athlete_id) then
    raise exception 'FAIL: outsider can read another athlete measurements.';
  end if;
  insert into v2_access_results values ('Outsider cannot read conversations, check-ins or measurements', 'PASS');

  blocked := false;
  begin
    insert into public.messages (sender_id, receiver_id, body)
    values (ctx.outsider_id, ctx.coach_id, 'Unauthorized transaction-only message');
  exception when insufficient_privilege or raise_exception then blocked := true;
  end;
  if not blocked then raise exception 'FAIL: unrelated account could send a message to coach.'; end if;
  insert into v2_access_results values ('Unrelated account cannot send a message', 'PASS');

  blocked := false;
  begin
    insert into public.check_ins (athlete_id, coach_id, body_weight)
    values (ctx.outsider_id, ctx.coach_id, 80);
  exception when insufficient_privilege or raise_exception then blocked := true;
  end;
  if not blocked then raise exception 'FAIL: outsider could submit a check-in to unrelated coach.'; end if;
  insert into v2_access_results values ('Unrelated athlete cannot submit a check-in to coach', 'PASS');

  if exists (select 1 from public.progress_photos where id = ctx.photo_id)
     or exists (select 1 from storage.objects where id = ctx.storage_id) then
    raise exception 'FAIL: outsider can read private photo metadata.';
  end if;
  insert into v2_access_results values ('Outsider cannot read private photo metadata', 'PASS');

  blocked := false;
  begin
    insert into storage.objects (bucket_id, name)
    values ('progress-photos', ctx.athlete_id::text || '/' || gen_random_uuid()::text || '.jpg');
  exception when insufficient_privilege or raise_exception then blocked := true;
  end;
  if not blocked then raise exception 'FAIL: outsider could upload into another athlete folder.'; end if;
  insert into v2_access_results values ('Outsider cannot insert another athlete photo metadata', 'PASS');
end $$;

reset role;

-- Anonymous requests cannot read the private photo even if a broader policy exists.
select set_config('request.jwt.claim.sub', '', true),
       set_config('request.jwt.claim.role', 'anon', true),
       set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

do $$
declare
  ctx record;
  visible_count integer := 0;
begin
  select * into strict ctx from v2_access_context;
  begin
    select count(*) into visible_count from storage.objects where id = ctx.storage_id;
  exception when insufficient_privilege then visible_count := 0;
  end;
  if visible_count <> 0 then raise exception 'FAIL: anonymous request can read private Storage metadata.'; end if;
  insert into v2_access_results values ('Anonymous request cannot read private photo metadata', 'PASS');
end $$;

reset role;
select set_config('request.jwt.claim.sub', '', true),
       set_config('request.jwt.claim.role', '', true),
       set_config('request.jwt.claims', '{}', true);

select jsonb_build_object(
  'status', 'PASS',
  'assertions', count(*),
  'checks', jsonb_agg(test order by test),
  'fixtures', 'Transaction-only; all changes rolled back by the next statement'
) as database_access_verification
from v2_access_results;

rollback;
