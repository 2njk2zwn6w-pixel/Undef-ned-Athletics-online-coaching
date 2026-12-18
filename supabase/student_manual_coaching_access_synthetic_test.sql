-- Run only against isolated staging, in the same transaction as the guard migration.
-- Runner appends ROLLBACK; this fixture must never be applied to a live project.
insert into auth.users(id,email,aud,role,created_at,updated_at)
values
('10000000-a712-4d67-bc43-b75f754c9b10','ua-manual-owner-synthetic@example.invalid','authenticated','authenticated',now(),now()),
('10000000-a712-4d67-bc43-b75f754c9b20','ua-manual-athlete-synthetic@example.invalid','authenticated','authenticated',now(),now()),
('10000000-a712-4d67-bc43-b75f754c9b30','ua-manual-coach-synthetic@example.invalid','authenticated','authenticated',now(),now());
insert into public.profiles(id,role,status)
values
('10000000-a712-4d67-bc43-b75f754c9b10','coach','active'),
('10000000-a712-4d67-bc43-b75f754c9b20','athlete','active'),
('10000000-a712-4d67-bc43-b75f754c9b30','coach','active')
on conflict(id) do update set role=excluded.role,status=excluded.status;
insert into internal.ua_platform_admins(user_id) values ('10000000-a712-4d67-bc43-b75f754c9b10');
insert into public.athlete_coaches(coach_id,athlete_id) values
('10000000-a712-4d67-bc43-b75f754c9b10','10000000-a712-4d67-bc43-b75f754c9b20');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-a712-4d67-bc43-b75f754c9b10', true);
insert into public.ua_student_manual_coaching_access(coach_id,athlete_id,coaching_level)
values ('10000000-a712-4d67-bc43-b75f754c9b10','10000000-a712-4d67-bc43-b75f754c9b20','standard');
do $$ begin
if (select count(*) from public.ua_student_manual_coaching_access where is_active) <> 1 then
  raise exception 'Founder could not read granted membership';
end if;
end $$;

select set_config('request.jwt.claim.sub', '10000000-a712-4d67-bc43-b75f754c9b20', true);
do $$ begin
if (select count(*) from public.ua_student_manual_coaching_access where coaching_level='standard') <> 1 then
  raise exception 'Member could not read own membership';
end if;
end $$;

select set_config('request.jwt.claim.sub', '10000000-a712-4d67-bc43-b75f754c9b30', true);
do $$ begin
if (select count(*) from public.ua_student_manual_coaching_access) <> 0 then
  raise exception 'Unrelated coach can read membership';
end if;
end $$;

select set_config('request.jwt.claim.sub', '10000000-a712-4d67-bc43-b75f754c9b10', true);
update public.ua_student_manual_coaching_access set is_active=false
where coach_id='10000000-a712-4d67-bc43-b75f754c9b10' and athlete_id='10000000-a712-4d67-bc43-b75f754c9b20';
select set_config('request.jwt.claim.sub', '10000000-a712-4d67-bc43-b75f754c9b20', true);
do $$ begin
if (select count(*) from public.ua_student_manual_coaching_access) <> 0 then
  raise exception 'Revoked grant still exposed';
end if;
end $$;
reset role;

do $$ begin
if exists(select 1 from public.ua_student_coaching_enrollments where athlete_id='10000000-a712-4d67-bc43-b75f754c9b20')
or exists(select 1 from public.ua_student_coaching_requests where athlete_id='10000000-a712-4d67-bc43-b75f754c9b20') then
raise exception 'Complimentary grant unexpectedly wrote to paid tables';
end if;
end $$;
