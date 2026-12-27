-- Supplement plan v1: additive migration. No existing tables or student data changed.
create table public.supplement_plan_items (
 id uuid primary key default gen_random_uuid(),
 coach_id uuid not null references public.profiles(id) on delete cascade,
 athlete_id uuid not null references public.profiles(id) on delete cascade,
 name text not null check (length(btrim(name)) between 1 and 120),
 usage_text text not null check (length(btrim(usage_text)) between 1 and 160),
 timing text not null check (length(btrim(timing)) between 1 and 120),
 notes text not null default '' check (length(notes) <= 1000),
 starts_on date not null default ((now() at time zone 'Europe/Istanbul')::date),
 ends_on date check (ends_on is null or ends_on >= starts_on),
 is_active boolean not null default true,
 created_at timestamptz not null default now(),
 check (coach_id <> athlete_id)
);
create index supplement_plan_items_coach_athlete_idx on public.supplement_plan_items(coach_id, athlete_id);
create index supplement_plan_items_athlete_idx on public.supplement_plan_items(athlete_id);
create table public.supplement_plan_checks (
 item_id uuid not null references public.supplement_plan_items(id) on delete cascade,
 athlete_id uuid not null references public.profiles(id) on delete cascade,
 check_date date not null default ((now() at time zone 'Europe/Istanbul')::date),
 created_at timestamptz not null default now(),
 primary key (item_id, athlete_id, check_date)
);
create index supplement_plan_checks_athlete_date_idx on public.supplement_plan_checks(athlete_id, check_date);
alter table public.supplement_plan_items enable row level security;
alter table public.supplement_plan_checks enable row level security;
-- Authenticated users require a current linked relationship; anonymous users have no grants.
revoke all on public.supplement_plan_items, public.supplement_plan_checks from anon, authenticated;
grant select, insert on public.supplement_plan_items to authenticated;
grant update (name, usage_text, timing, notes, starts_on, ends_on, is_active) on public.supplement_plan_items to authenticated;
grant select, insert, delete on public.supplement_plan_checks to authenticated;
create policy supplement_items_participant_read on public.supplement_plan_items for select to authenticated using (
 ((select auth.uid()) = coach_id or (select auth.uid()) = athlete_id)
 and exists (select 1 from public.athlete_coaches ac where ac.coach_id = supplement_plan_items.coach_id and ac.athlete_id = supplement_plan_items.athlete_id)
 and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and coalesce(p.status,'active') = 'active')
);
create policy supplement_items_coach_insert on public.supplement_plan_items for insert to authenticated with check (
 coach_id = (select auth.uid())
 and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'coach' and coalesce(p.status,'active') = 'active')
 and exists (select 1 from public.athlete_coaches ac where ac.coach_id = supplement_plan_items.coach_id and ac.athlete_id = supplement_plan_items.athlete_id)
);
create policy supplement_items_coach_update on public.supplement_plan_items for update to authenticated using (
 coach_id = (select auth.uid())
 and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'coach' and coalesce(p.status,'active') = 'active')
 and exists (select 1 from public.athlete_coaches ac where ac.coach_id = supplement_plan_items.coach_id and ac.athlete_id = supplement_plan_items.athlete_id)
) with check (
 coach_id = (select auth.uid())
 and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'coach' and coalesce(p.status,'active') = 'active')
 and exists (select 1 from public.athlete_coaches ac where ac.coach_id = supplement_plan_items.coach_id and ac.athlete_id = supplement_plan_items.athlete_id)
);
create policy supplement_checks_participant_read on public.supplement_plan_checks for select to authenticated using (
 exists (select 1 from public.supplement_plan_items i where i.id = supplement_plan_checks.item_id and i.athlete_id = supplement_plan_checks.athlete_id
 and ((select auth.uid()) = i.coach_id or (select auth.uid()) = i.athlete_id))
);
create policy supplement_checks_athlete_insert on public.supplement_plan_checks for insert to authenticated with check (
 athlete_id = (select auth.uid()) and check_date = ((now() at time zone 'Europe/Istanbul')::date)
 and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'athlete' and coalesce(p.status,'active') = 'active')
 and exists (select 1 from public.supplement_plan_items i where i.id = supplement_plan_checks.item_id and i.athlete_id = supplement_plan_checks.athlete_id and i.is_active and i.starts_on <= supplement_plan_checks.check_date and (i.ends_on is null or i.ends_on >= supplement_plan_checks.check_date))
);
create policy supplement_checks_athlete_delete on public.supplement_plan_checks for delete to authenticated using (
 athlete_id = (select auth.uid()) and check_date = ((now() at time zone 'Europe/Istanbul')::date)
 and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'athlete' and coalesce(p.status,'active') = 'active')
 and exists (select 1 from public.supplement_plan_items i where i.id = supplement_plan_checks.item_id and i.athlete_id = supplement_plan_checks.athlete_id)
);
