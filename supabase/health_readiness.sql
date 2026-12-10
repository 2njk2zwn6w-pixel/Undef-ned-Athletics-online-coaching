-- Safe, read-only database readiness probe used by /api/health.
-- Invoker permissions only: the function returns a constant without reading user data.
create or replace function public.ua_health_ping()
returns integer
language sql
stable
security invoker
set search_path = ''
as $$
  select 1;
$$;

revoke all on function public.ua_health_ping() from public;
grant execute on function public.ua_health_ping() to anon, authenticated;
