-- Securely return only the signed-in user's profile role.
create or replace function public.get_my_profile_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = auth.uid()
  limit 1;
$$;

revoke all on function public.get_my_profile_role() from public;
grant execute on function public.get_my_profile_role() to authenticated;
