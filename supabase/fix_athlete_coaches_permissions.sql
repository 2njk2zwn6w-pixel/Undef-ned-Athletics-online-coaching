-- Undefined Online Coaching: grant the minimum table privileges needed by the coach dashboard.
-- Row Level Security policies remain enabled and continue to restrict which rows users can access.

grant select on table public.profiles to authenticated;
grant select, insert, delete on table public.athlete_coaches to authenticated;

-- Ensure the coach linking RPC remains callable by signed-in users.
grant execute on function public.coach_add_athlete_by_email(text) to authenticated;
