begin;

-- Only a founder issuing a complimentary entitlement for an already-linked athlete.
-- No paid request, enrollment or notification is created or changed.
create table public.ua_student_manual_coaching_access (
  coach_id uuid not null,
  athlete_id uuid not null,
  coaching_level text not null check (coaching_level in ('standard','advanced')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (coach_id, athlete_id),
  foreign key (coach_id, athlete_id)
    references public.athlete_coaches(coach_id, athlete_id) on delete cascade,
  check (coach_id <> athlete_id)
);

alter table public.ua_student_manual_coaching_access enable row level security;
revoke all on table public.ua_student_manual_coaching_access from public, anon, authenticated;
grant select on table public.ua_student_manual_coaching_access to authenticated;
grant insert (coach_id, athlete_id, coaching_level) on table public.ua_student_manual_coaching_access to authenticated;
grant update (coaching_level, is_active) on table public.ua_student_manual_coaching_access to authenticated;

create policy ua_manual_access_owner_read on public.ua_student_manual_coaching_access
  for select to authenticated using (
    coach_id = (select auth.uid()) and (select public.ua_is_platform_admin())
    and exists (select 1 from public.profiles c where c.id = coach_id and c.role = 'coach' and c.status = 'active')
  );

create policy ua_manual_access_athlete_read on public.ua_student_manual_coaching_access
  for select to authenticated using (
    athlete_id = (select auth.uid()) and is_active
    and exists (select 1 from public.profiles a where a.id = athlete_id and a.role = 'athlete' and a.status = 'active')
    and exists (select 1 from public.athlete_coaches l
      where l.coach_id = ua_student_manual_coaching_access.coach_id
        and l.athlete_id = ua_student_manual_coaching_access.athlete_id)
  );

create policy ua_manual_access_owner_create on public.ua_student_manual_coaching_access
  for insert to authenticated with check (
    coach_id = (select auth.uid()) and (select public.ua_is_platform_admin()) and is_active
    and exists (select 1 from public.profiles c where c.id = coach_id and c.role = 'coach' and c.status = 'active')
    and exists (select 1 from public.profiles a where a.id = athlete_id and a.role = 'athlete' and a.status = 'active')
    and exists (select 1 from public.athlete_coaches l
      where l.coach_id = ua_student_manual_coaching_access.coach_id
        and l.athlete_id = ua_student_manual_coaching_access.athlete_id)
  );

create policy ua_manual_access_owner_modify on public.ua_student_manual_coaching_access
  for update to authenticated
  using (
    coach_id = (select auth.uid()) and (select public.ua_is_platform_admin())
    and exists (select 1 from public.profiles c where c.id = coach_id and c.role = 'coach' and c.status = 'active')
  )
  with check (
    coach_id = (select auth.uid()) and (select public.ua_is_platform_admin())
    and exists (select 1 from public.profiles c where c.id = coach_id and c.role = 'coach' and c.status = 'active')
    and (not is_active or exists (select 1 from public.profiles a where a.id = athlete_id and a.role = 'athlete' and a.status = 'active'))
    and exists (select 1 from public.athlete_coaches l
      where l.coach_id = ua_student_manual_coaching_access.coach_id
        and l.athlete_id = ua_student_manual_coaching_access.athlete_id)
  );
commit;
