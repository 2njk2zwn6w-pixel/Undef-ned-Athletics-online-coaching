-- Align the v1.3 test database with the existing production check-in fields.
alter table public.check_ins
  add column if not exists adherence_scale integer not null default 10,
  add column if not exists coach_viewed_at timestamptz;

create or replace function public.mark_checkin_viewed(p_checkin_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  viewer uuid := (select auth.uid());
  seen_at timestamptz;
begin
  if viewer is null then
    raise exception 'Oturum gerekli';
  end if;
  update public.check_ins c
  set coach_viewed_at = coalesce(c.coach_viewed_at, now())
  where c.id = p_checkin_id
    and c.coach_id = viewer
    and exists (select 1 from public.profiles p where p.id = viewer and p.role = 'coach' and p.status = 'active')
    and exists (select 1 from public.athlete_coaches ac where ac.athlete_id = c.athlete_id and ac.coach_id = viewer)
  returning c.coach_viewed_at into seen_at;
  if seen_at is null then
    raise exception 'Form kontrolüne erişim yetkisi yok';
  end if;
  return seen_at;
end;
$$;

revoke all on function public.mark_checkin_viewed(uuid) from public, anon;
grant execute on function public.mark_checkin_viewed(uuid) to authenticated;
