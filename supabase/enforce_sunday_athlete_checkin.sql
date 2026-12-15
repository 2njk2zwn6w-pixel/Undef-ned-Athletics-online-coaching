-- Restrict athlete weekly submissions at the database boundary.
-- Does not alter coach review operations or historical read access.
create or replace function public.enforce_sunday_athlete_checkin()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  istanbul_today date := (now() at time zone 'Europe/Istanbul')::date;
begin
  -- Coaches may review existing submissions on any day.
  if tg_op = 'UPDATE' and auth.uid() = old.coach_id then
    return new;
  end if;
  if auth.uid() is null or auth.uid() <> new.athlete_id then
    raise exception 'Form Check yalnızca ilgili sporcu tarafından gönderilebilir.';
  end if;
  if extract(isodow from istanbul_today) <> 7 or new.check_in_date <> istanbul_today then
    raise exception 'Form Check yalnızca Pazar günü ve bugünün tarihi için gönderilebilir.';
  end if;
  return new;
end;
$$;
revoke all on function public.enforce_sunday_athlete_checkin() from public, anon, authenticated;
drop trigger if exists trg_sunday_athlete_checkin on public.check_ins;
create trigger trg_sunday_athlete_checkin
before insert or update on public.check_ins
for each row execute function public.enforce_sunday_athlete_checkin();
