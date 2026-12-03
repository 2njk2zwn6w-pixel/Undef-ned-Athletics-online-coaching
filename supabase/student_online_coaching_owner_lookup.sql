create or replace function public.ua_public_coach_owner()
returns uuid language sql stable security definer set search_path=''
as $$
  select a.user_id from internal.ua_platform_admins a
  join public.profiles p on p.id=a.user_id and p.role='coach' and p.status='active'
  where auth.uid() is not null order by a.user_id limit 1;
$$;
revoke all on function public.ua_public_coach_owner() from public,anon;
grant execute on function public.ua_public_coach_owner() to authenticated;