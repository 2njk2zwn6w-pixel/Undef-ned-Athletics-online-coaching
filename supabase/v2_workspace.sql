-- Undefined V2 workspace: additive upgrade for the existing Supabase project.
-- Existing accounts, plans and ua_v2_logs are retained.

create table if not exists public.food_library (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 160),
  brand text not null default '' check (length(brand) <= 160),
  calories numeric(8,2) not null check (calories between 0 and 1000),
  protein_g numeric(7,2) not null check (protein_g between 0 and 100),
  carbs_g numeric(7,2) not null check (carbs_g between 0 and 100),
  fats_g numeric(7,2) not null check (fats_g between 0 and 100),
  source text not null default '' check (length(source) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists food_library_coach_idx on public.food_library(coach_id);
alter table public.food_library enable row level security;
drop policy if exists food_library_owner on public.food_library;
create policy food_library_owner on public.food_library for all to authenticated
using (coach_id=(select auth.uid()))
with check (coach_id=(select auth.uid()) and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='coach'));
revoke all on public.food_library from anon,authenticated;
grant select,insert,update,delete on public.food_library to authenticated;

create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  plan_id uuid not null references public.training_plans(id) on delete restrict,
  day_id text not null check(length(day_id) between 1 and 160),
  day_name text not null check(length(day_name) between 1 and 160),
  program_title text not null check(length(program_title) between 1 and 160),
  day_snapshot jsonb not null default '{}'::jsonb check(jsonb_typeof(day_snapshot)='object'),
  log_date date not null default current_date,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  completed_sets integer not null default 0 check(completed_sets>=0),
  total_volume numeric(14,2) not null default 0 check(total_volume>=0),
  planned_sets integer not null check(planned_sets between 1 and 3000),
  notes text not null default '' check(length(notes)<=4000),
  check(completed_at is null or completed_at>=started_at),
  unique(id,athlete_id)
);
create unique index if not exists workout_sessions_one_active_idx on public.workout_sessions(athlete_id) where completed_at is null;
create index if not exists workout_sessions_athlete_date_idx on public.workout_sessions(athlete_id,log_date desc);
create index if not exists workout_sessions_plan_idx on public.workout_sessions(plan_id);

create table if not exists public.workout_sets (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null,
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  exercise_id text not null check(length(exercise_id) between 1 and 160),
  exercise_name text not null check(length(exercise_name) between 1 and 160),
  set_index integer not null check(set_index between 0 and 29),
  weight_kg numeric(8,2) not null check(weight_kg between 0 and 2000),
  reps integer not null check(reps between 1 and 1000),
  completed boolean not null default true,
  updated_at timestamptz not null default now(),
  foreign key(session_id,athlete_id) references public.workout_sessions(id,athlete_id) on delete cascade,
  unique(session_id,exercise_id,set_index)
);
create index if not exists workout_sets_athlete_exercise_idx on public.workout_sets(athlete_id,exercise_id,updated_at desc);

alter table public.workout_sessions enable row level security;
alter table public.workout_sets enable row level security;
revoke all on public.workout_sessions,public.workout_sets from anon,authenticated;
grant select,insert,update on public.workout_sessions,public.workout_sets to authenticated;

drop policy if exists workout_sessions_read on public.workout_sessions;
create policy workout_sessions_read on public.workout_sessions for select to authenticated
using (athlete_id=(select auth.uid()) or public.is_assigned_athlete(athlete_id));
drop policy if exists workout_sessions_insert on public.workout_sessions;
create policy workout_sessions_insert on public.workout_sessions for insert to authenticated
with check (athlete_id=(select auth.uid()) and completed_at is null and exists(select 1 from public.training_plans p where p.id=plan_id and p.athlete_id=(select auth.uid()) and p.is_active));
drop policy if exists workout_sessions_update on public.workout_sessions;
create policy workout_sessions_update on public.workout_sessions for update to authenticated
using (athlete_id=(select auth.uid())) with check(athlete_id=(select auth.uid()));

drop policy if exists workout_sets_read on public.workout_sets;
create policy workout_sets_read on public.workout_sets for select to authenticated
using (athlete_id=(select auth.uid()) or public.is_assigned_athlete(athlete_id));
drop policy if exists workout_sets_insert on public.workout_sets;
create policy workout_sets_insert on public.workout_sets for insert to authenticated
with check(athlete_id=(select auth.uid()) and exists(select 1 from public.workout_sessions s where s.id=session_id and s.athlete_id=(select auth.uid()) and s.completed_at is null));
drop policy if exists workout_sets_update on public.workout_sets;
create policy workout_sets_update on public.workout_sets for update to authenticated
using(athlete_id=(select auth.uid()))
with check(athlete_id=(select auth.uid()) and exists(select 1 from public.workout_sessions s where s.id=session_id and s.athlete_id=(select auth.uid()) and s.completed_at is null));

create or replace function public.v2_guard_workout_session()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if auth.uid() is null or new.athlete_id <> auth.uid() then
    raise exception 'Antrenman kaydı için sporcu oturumu gereklidir.';
  end if;
  if tg_op='INSERT' then
    new.started_at=now(); new.completed_at=null; new.completed_sets=0; new.total_volume=0;
  else
    if new.id is distinct from old.id or new.athlete_id is distinct from old.athlete_id
       or new.plan_id is distinct from old.plan_id or new.day_id is distinct from old.day_id
       or new.day_name is distinct from old.day_name or new.program_title is distinct from old.program_title
       or new.day_snapshot is distinct from old.day_snapshot or new.planned_sets is distinct from old.planned_sets
       or new.log_date is distinct from old.log_date or new.started_at is distinct from old.started_at then
      raise exception 'Başlatılmış antrenmanın kimliği ve planı değiştirilemez.';
    end if;
    if old.completed_at is not null then raise exception 'Tamamlanmış antrenman değiştirilemez.'; end if;
    if new.completed_at is not null then new.completed_at=now(); end if;
    select count(*) filter(where s.completed),coalesce(sum(s.weight_kg*s.reps) filter(where s.completed),0)
      into new.completed_sets,new.total_volume from public.workout_sets s where s.session_id=old.id;
  end if;
  return new;
end;
$$;
revoke all on function public.v2_guard_workout_session() from public,anon,authenticated;
drop trigger if exists v2_guard_workout_session on public.workout_sessions;
create trigger v2_guard_workout_session before insert or update on public.workout_sessions for each row execute function public.v2_guard_workout_session();

create or replace function public.v2_guard_workout_set()
returns trigger language plpgsql security invoker set search_path='' as $$
declare target public.workout_sessions;
begin
  if auth.uid() is null or new.athlete_id <> auth.uid() then raise exception 'Yalnızca kendi setini kaydedebilirsin.'; end if;
  select * into target from public.workout_sessions where id=new.session_id and athlete_id=auth.uid() for update;
  if not found or target.completed_at is not null then raise exception 'Bu antrenman tamamlandı veya erişilemiyor.'; end if;
  if tg_op='UPDATE' and (new.id is distinct from old.id or new.session_id is distinct from old.session_id
     or new.athlete_id is distinct from old.athlete_id or new.exercise_id is distinct from old.exercise_id
     or new.set_index is distinct from old.set_index) then raise exception 'Set kimliği değiştirilemez.'; end if;
  new.updated_at=now();
  return new;
end;
$$;
revoke all on function public.v2_guard_workout_set() from public,anon,authenticated;
drop trigger if exists v2_guard_workout_set on public.workout_sets;
create trigger v2_guard_workout_set before insert or update on public.workout_sets for each row execute function public.v2_guard_workout_set();

-- Tables created in the prior upgrade had RLS but lacked Data API write grants.
-- Identity/role/feedback protection remains enforced by the existing triggers.
grant select on public.profiles,public.body_measurements,public.daily_logs,public.check_ins,public.progress_photos,public.messages,public.coach_notes to authenticated;
revoke update on public.profiles from authenticated;
grant update(full_name,height_cm,weight_kg,age,goal,start_date,daily_step_target,daily_cardio_target_min,daily_water_target_l,status,updated_at) on public.profiles to authenticated;
grant insert on public.body_measurements,public.progress_photos to authenticated;
revoke insert on public.messages from authenticated;
grant insert(id,sender_id,receiver_id,body) on public.messages to authenticated;
grant insert,update on public.daily_logs,public.check_ins,public.coach_notes to authenticated;
grant delete on public.progress_photos to authenticated;
revoke update on public.messages from authenticated;
grant update(read_at) on public.messages to authenticated;
revoke all on public.body_measurements,public.daily_logs,public.check_ins,public.progress_photos,public.messages,public.coach_notes from anon;
create unique index if not exists check_ins_athlete_coach_day_uidx on public.check_ins(athlete_id,coach_id,check_in_date);
create index if not exists check_ins_coach_status_idx on public.check_ins(coach_id,status);
create index if not exists messages_receiver_unread_idx on public.messages(receiver_id,created_at desc) where read_at is null;
create index if not exists progress_photos_athlete_date_idx on public.progress_photos(athlete_id,taken_on desc);
create index if not exists body_measurements_athlete_date_idx on public.body_measurements(athlete_id,measured_on desc);
revoke all on function public.handle_new_user() from public,anon,authenticated;

-- Retain private photo storage. Never expose progress images through a public bucket.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('progress-photos','progress-photos',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists progress_photos_bucket_read on storage.objects;
create policy progress_photos_bucket_read on storage.objects for select to authenticated
using(bucket_id='progress-photos' and ((storage.foldername(name))[1]=(select auth.uid())::text or
  case when (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then public.is_assigned_athlete(((storage.foldername(name))[1])::uuid) else false end));
drop policy if exists progress_photos_bucket_insert on storage.objects;
create policy progress_photos_bucket_insert on storage.objects for insert to authenticated
with check(bucket_id='progress-photos' and (storage.foldername(name))[1]=(select auth.uid())::text and array_length(storage.foldername(name),1)=1 and strpos(name,'..')=0);
drop policy if exists progress_photos_bucket_delete on storage.objects;
create policy progress_photos_bucket_delete on storage.objects for delete to authenticated
using(bucket_id='progress-photos' and ((storage.foldername(name))[1]=(select auth.uid())::text or
  case when (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then public.is_assigned_athlete(((storage.foldername(name))[1])::uuid) else false end));
