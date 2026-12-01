-- Undefined Online Coaching — initial database schema
-- Run once in Supabase SQL Editor. Safe to re-run.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'athlete' check (role in ('coach','athlete')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.athlete_coaches (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles(id) on delete cascade,
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (coach_id, athlete_id),
  check (coach_id <> athlete_id)
);

create table if not exists public.training_plans (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles(id) on delete cascade,
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  plan_data jsonb not null default '{}'::jsonb,
  starts_on date,
  ends_on date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.nutrition_plans (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles(id) on delete cascade,
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  plan_data jsonb not null default '{}'::jsonb,
  calories integer,
  protein_g numeric(7,2),
  carbs_g numeric(7,2),
  fats_g numeric(7,2),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.check_ins (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  coach_id uuid not null references public.profiles(id) on delete cascade,
  check_in_date date not null default current_date,
  body_weight numeric(6,2),
  waist_cm numeric(6,2),
  steps integer,
  cardio_minutes integer,
  water_liters numeric(4,2),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  check (sender_id <> receiver_id)
);

create index if not exists athlete_coaches_coach_idx on public.athlete_coaches(coach_id);
create index if not exists athlete_coaches_athlete_idx on public.athlete_coaches(athlete_id);
create index if not exists training_plans_athlete_idx on public.training_plans(athlete_id, is_active);
create index if not exists nutrition_plans_athlete_idx on public.nutrition_plans(athlete_id, is_active);
create index if not exists check_ins_athlete_date_idx on public.check_ins(athlete_id, check_in_date desc);
create index if not exists messages_pair_idx on public.messages(sender_id, receiver_id, created_at desc);

insert into public.profiles (id, email, full_name, role)
select id, email, coalesce(raw_user_meta_data ->> 'full_name',''), 'athlete'
from auth.users
on conflict (id) do update set email = excluded.email;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name',''), 'athlete')
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

CREATE OR REPLACE FUNCTION public.is_assigned_athlete(target_athlete uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from public.athlete_coaches ac
    where ac.coach_id = auth.uid() and ac.athlete_id = target_athlete
  );
$function$;


CREATE OR REPLACE FUNCTION public.coach_add_athlete_by_email(target_email text)
 RETURNS TABLE(athlete_id uuid, athlete_email text, athlete_name text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
#variable_conflict use_column
declare
  caller_role text;
  target_user_id uuid;
  target_user_email text;
  target_name text;
  target_role text;
  normalized_target text;
begin
  select p.role into caller_role
  from public.profiles p
  where p.id = auth.uid();

  if caller_role is distinct from 'coach' then
    raise exception 'Yalnızca koç hesapları sporcu ekleyebilir.';
  end if;

  normalized_target := lower(replace(replace(trim(target_email), 'İ', 'i'), 'I', 'i'));

  select u.id, u.email, coalesce(p.full_name, u.raw_user_meta_data ->> 'full_name', ''), p.role
  into target_user_id, target_user_email, target_name, target_role
  from auth.users u
  left join public.profiles p on p.id = u.id
  where lower(replace(replace(trim(u.email), 'İ', 'i'), 'I', 'i')) = normalized_target
  limit 1;

  if target_user_id is null then
    raise exception 'Bu e-posta ile kayıtlı sporcu bulunamadı. Önce sporcu hesabı oluşturulmalı.';
  end if;

  if target_user_id = auth.uid() then
    raise exception 'Kendi hesabınızı sporcu olarak ekleyemezsiniz.';
  end if;

  if target_role is distinct from 'athlete' then
    raise exception 'Yalnızca sporcu rolündeki hesaplar sporcu olarak eklenebilir.';
  end if;

  insert into public.athlete_coaches (coach_id, athlete_id)
  values (auth.uid(), target_user_id)
  on conflict (coach_id, athlete_id) do nothing;

  return query select target_user_id, target_user_email, target_name;
end;
$function$;

grant execute on function public.coach_add_athlete_by_email(text) to authenticated;

alter table public.profiles enable row level security;
alter table public.athlete_coaches enable row level security;
alter table public.training_plans enable row level security;
alter table public.nutrition_plans enable row level security;
alter table public.check_ins enable row level security;
alter table public.messages enable row level security;

drop policy if exists "profiles_update_self" on public.profiles;

drop policy if exists "profiles_read_self_or_assigned_coach" on public.profiles;
create policy "profiles_read_self_or_assigned_coach" on public.profiles
for select to authenticated
using (id = auth.uid() or public.is_assigned_athlete(id) or exists (
  select 1 from public.athlete_coaches ac where ac.athlete_id = auth.uid() and ac.coach_id = profiles.id
));

drop policy if exists "relationships_read_participants" on public.athlete_coaches;
create policy "relationships_read_participants" on public.athlete_coaches
for select to authenticated
using (coach_id = auth.uid() or athlete_id = auth.uid());

drop policy if exists "relationships_coach_insert" on public.athlete_coaches;
create policy "relationships_coach_insert" on public.athlete_coaches
for insert to authenticated
with check (coach_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'coach') and exists (select 1 from public.profiles p where p.id = athlete_id and p.role = 'athlete'));

drop policy if exists "relationships_coach_delete" on public.athlete_coaches;
create policy "relationships_coach_delete" on public.athlete_coaches
for delete to authenticated
using (coach_id = auth.uid());

drop policy if exists "training_plans_participant_read" on public.training_plans;
create policy "training_plans_participant_read" on public.training_plans
for select to authenticated
using (coach_id = auth.uid() or athlete_id = auth.uid());

drop policy if exists "training_plans_coach_write" on public.training_plans;
create policy "training_plans_coach_write" on public.training_plans
for all to authenticated
using (coach_id = auth.uid() and public.is_assigned_athlete(athlete_id))
with check (coach_id = auth.uid() and public.is_assigned_athlete(athlete_id));

drop policy if exists "nutrition_plans_participant_read" on public.nutrition_plans;
create policy "nutrition_plans_participant_read" on public.nutrition_plans
for select to authenticated
using (coach_id = auth.uid() or athlete_id = auth.uid());

drop policy if exists "nutrition_plans_coach_write" on public.nutrition_plans;
create policy "nutrition_plans_coach_write" on public.nutrition_plans
for all to authenticated
using (coach_id = auth.uid() and public.is_assigned_athlete(athlete_id))
with check (coach_id = auth.uid() and public.is_assigned_athlete(athlete_id));

drop policy if exists "check_ins_participant_read" on public.check_ins;
create policy "check_ins_participant_read" on public.check_ins
for select to authenticated
using (athlete_id = auth.uid() or coach_id = auth.uid());

drop policy if exists "check_ins_athlete_insert" on public.check_ins;
create policy "check_ins_athlete_insert" on public.check_ins
for insert to authenticated
with check (athlete_id = auth.uid() and exists (select 1 from public.athlete_coaches ac where ac.athlete_id = auth.uid() and ac.coach_id = check_ins.coach_id));

drop policy if exists "check_ins_athlete_update" on public.check_ins;
create policy "check_ins_athlete_update" on public.check_ins
for update to authenticated
using (athlete_id = auth.uid())
with check (athlete_id = auth.uid());

drop policy if exists "messages_read_pair" on public.messages;
create policy "messages_read_pair" on public.messages
for select to authenticated
using (sender_id = auth.uid() or receiver_id = auth.uid());

drop policy if exists "messages_send_as_self" on public.messages;
create policy "messages_send_as_self" on public.messages
for insert to authenticated
with check (sender_id = auth.uid() and exists (
  select 1 from public.athlete_coaches ac
  where (ac.coach_id = sender_id and ac.athlete_id = receiver_id)
     or (ac.athlete_id = sender_id and ac.coach_id = receiver_id)
));

-- IMPORTANT: New signups are athletes by default. Promote your own account to coach
-- manually after creating it, using the SQL command documented in README.

CREATE OR REPLACE FUNCTION public.get_my_profile_role()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select p.role
  from public.profiles p
  where p.id = auth.uid()
  limit 1;
$function$;

-- Application reads and scoped writes require table grants as well as RLS.
grant select on public.profiles to authenticated;
grant select,insert,delete on public.athlete_coaches to authenticated;
grant select,insert,update on public.training_plans,public.nutrition_plans to authenticated;
revoke all on function public.handle_new_user() from public,anon,authenticated;
revoke all on function public.coach_add_athlete_by_email(text) from public,anon;
grant execute on function public.coach_add_athlete_by_email(text) to authenticated;
revoke all on function public.get_my_profile_role() from public,anon;
grant execute on function public.get_my_profile_role() to authenticated;
revoke all on function public.is_assigned_athlete(uuid) from public,anon;
grant execute on function public.is_assigned_athlete(uuid) to authenticated;
