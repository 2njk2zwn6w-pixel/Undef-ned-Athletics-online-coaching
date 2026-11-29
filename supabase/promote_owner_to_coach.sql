-- Undefined Online Coaching: promote the owner's account to coach.
-- Run this once in Supabase SQL Editor while signed in as the project owner.
-- This changes only the profile role; it does not alter the auth account or password.

do $$
declare
  target_user_id uuid;
begin
  select id
    into target_user_id
  from auth.users
  where lower(email) = lower('erenalbayrakk@icloud.com')
  limit 1;

  if target_user_id is null then
    raise exception 'Kullanıcı bulunamadı: erenalbayrakk@icloud.com';
  end if;

  update public.profiles
  set role = 'coach',
      updated_at = now()
  where id = target_user_id;

  if not found then
    raise exception 'Profil kaydı bulunamadı. Önce profiles kaydını oluşturun.';
  end if;
end;
$$;

select id, email, role
from public.profiles
where lower(email) = lower('erenalbayrakk@icloud.com');
