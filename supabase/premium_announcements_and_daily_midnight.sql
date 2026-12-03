-- Undefined Athletics Premium UI v3: owner announcements and midnight daily closeout.
-- Preserve all existing workouts, meal logs, daily logs and coaching subscriptions.
create table if not exists public.ua_announcements (
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null references auth.users(id),
 title text not null check(char_length(btrim(title)) between 3 and 90),
 body text not null check(char_length(btrim(body)) between 5 and 700),
 is_active boolean not null default true,
 pinned boolean not null default false,
 ticker boolean not null default true,
 published_at timestamptz not null default now(),
 expires_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(expires_at is null or expires_at > published_at)
);
create index if not exists ua_announcements_active_idx on public.ua_announcements(is_active,published_at desc);
alter table public.ua_announcements enable row level security;
revoke all on public.ua_announcements from public,anon,authenticated;
grant select,insert,update,delete on public.ua_announcements to authenticated;
create policy ua_announcements_visible_to_authenticated
on public.ua_announcements for select to authenticated
using (
 (is_active and published_at <= now() and (expires_at is null or expires_at > now()))
 or (select public.ua_is_platform_admin())
);
create policy ua_announcements_insert_owner on public.ua_announcements
for insert to authenticated with check ((select public.ua_is_platform_admin()) and author_id = (select auth.uid()));
create policy ua_announcements_update_owner on public.ua_announcements
for update to authenticated using ((select public.ua_is_platform_admin()))
with check ((select public.ua_is_platform_admin()) and author_id=(select auth.uid()));
create policy ua_announcements_delete_owner on public.ua_announcements
for delete to authenticated using ((select public.ua_is_platform_admin()));

alter table public.daily_logs
 add column if not exists energy_level smallint check(energy_level between 1 and 5),
 add column if not exists closed_at timestamptz;

create or replace function internal.ua_daily_midnight_guard() returns trigger
language plpgsql security definer set search_path=''
as $$
begin
 if auth.uid() is not null then
  if new.athlete_id is distinct from auth.uid() then
    raise exception 'Günlük kayıt yalnızca kendi hesabına kaydedilebilir.';
  end if;
  if new.log_date <> (now() at time zone 'Europe/Istanbul')::date then
    raise exception 'Günlük kayıtları sadece Türkiye saatine göre aynı gün 00.00 öncesinde düzenleyebilirsin.';
  end if;
 end if;
 if new.closed_at is not null and new.energy_level is null then
    raise exception 'Günü tamamlamak için enerji seviyeni seç.';
 end if;
 if new.closed_at is not null and new.closed_at > now() + interval '30 seconds' then
    raise exception 'İleri tarihli gün sonu kaydı geçersiz.';
 end if;
 return new;
end; $$;
drop trigger if exists ua_daily_midnight_guard on public.daily_logs;
create trigger ua_daily_midnight_guard before insert or update on public.daily_logs
for each row execute function internal.ua_daily_midnight_guard();
