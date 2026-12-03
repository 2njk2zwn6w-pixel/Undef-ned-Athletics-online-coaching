-- Undefined Athletics Web Push: secure per-device subscriptions and delivery jobs.
-- No VAPID private keys or dispatcher credentials are committed to the repository.
create schema if not exists internal;
revoke all on schema internal from public, anon, authenticated;

create table if not exists public.ua_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) between 30 and 2048 and endpoint like 'https://%'),
  p256dh text not null check (char_length(p256dh) between 40 and 200),
  auth_key text not null check (char_length(auth_key) between 15 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ua_push_subscriptions_user_idx on public.ua_push_subscriptions(user_id);
alter table public.ua_push_subscriptions enable row level security;
revoke all on public.ua_push_subscriptions from anon;
grant select, insert, update, delete on public.ua_push_subscriptions to authenticated;
drop policy if exists ua_push_subscriptions_select on public.ua_push_subscriptions;
create policy ua_push_subscriptions_select on public.ua_push_subscriptions
 for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists ua_push_subscriptions_insert on public.ua_push_subscriptions;
create policy ua_push_subscriptions_insert on public.ua_push_subscriptions
 for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists ua_push_subscriptions_update on public.ua_push_subscriptions;
create policy ua_push_subscriptions_update on public.ua_push_subscriptions
 for update to authenticated using (user_id = (select auth.uid()))
 with check (user_id = (select auth.uid()));
drop policy if exists ua_push_subscriptions_delete on public.ua_push_subscriptions;
create policy ua_push_subscriptions_delete on public.ua_push_subscriptions
 for delete to authenticated using (user_id = (select auth.uid()));

-- Keep one account from creating arbitrarily many delivery targets.
create or replace function internal.ua_push_subscription_limit()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if (select count(*) from public.ua_push_subscriptions s where s.user_id = new.user_id) >= 5 then
    raise exception 'En fazla 5 cihazda bildirim etkinleştirilebilir.';
  end if;
  return new;
end;
$$;
revoke all on function internal.ua_push_subscription_limit() from public, anon, authenticated;
drop trigger if exists ua_push_subscription_limit_trigger on public.ua_push_subscriptions;
create trigger ua_push_subscription_limit_trigger before insert on public.ua_push_subscriptions
  for each row execute function internal.ua_push_subscription_limit();

create table if not exists internal.ua_push_deliveries (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null references public.notifications(id) on delete cascade,
  subscription_id uuid not null references public.ua_push_subscriptions(id) on delete cascade,
  status text not null default 'processing' check (status in ('processing', 'sent', 'failed')),
  attempts integer not null default 1,
  attempted_at timestamptz not null default now(),
  status_code integer,
  last_error text,
  unique(notification_id, subscription_id)
);
alter table internal.ua_push_deliveries enable row level security;
revoke all on internal.ua_push_deliveries from public, anon, authenticated;

-- A random, unguessable token is kept only in Supabase Vault.
do $$
begin
  if not exists (select 1 from vault.decrypted_secrets v where v.name = 'ua_push_worker_token') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'ua_push_worker_token');
  end if;
end;
$$;

-- Public VAPID key is safe to expose to signed-in browsers.
create or replace function public.ua_push_public_key()
returns text language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Oturum gerekli.'; end if;
  return (select v.decrypted_secret from vault.decrypted_secrets v where v.name = 'ua_push_vapid_public' limit 1);
end;
$$;
revoke all on function public.ua_push_public_key() from public, anon;
grant execute on function public.ua_push_public_key() to authenticated;

-- Worker-only RPCs. These names are in public only for PostgREST service-role access.
create or replace function public.ua_push_authorize_worker(p_token text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(
    select 1 from vault.decrypted_secrets v
    where v.name = 'ua_push_worker_token'
      and v.decrypted_secret = p_token
      and length(p_token) = 64
  );
$$;

create or replace function public.ua_push_vapid_keys()
returns table(public_key text, private_key text)
language sql stable security definer set search_path = '' as $$
  select
    (select v.decrypted_secret from vault.decrypted_secrets v where v.name = 'ua_push_vapid_public' limit 1),
    (select v.decrypted_secret from vault.decrypted_secrets v where v.name = 'ua_push_vapid_private' limit 1);
$$;

create or replace function public.ua_push_initialize_vapid(p_public_key text, p_private_key text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if length(p_public_key) <> 87 or p_public_key !~ '^[A-Za-z0-9_-]+$'
     or length(p_private_key) <> 43 or p_private_key !~ '^[A-Za-z0-9_-]+$' then
    raise exception 'Geçersiz VAPID anahtarları';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(93722651);
  if not exists (select 1 from vault.decrypted_secrets where name = 'ua_push_vapid_public') then
    perform vault.create_secret(p_public_key, 'ua_push_vapid_public');
    perform vault.create_secret(p_private_key, 'ua_push_vapid_private');
  end if;
  return true;
end;
$$;

create or replace function public.ua_push_claim(p_notification_id uuid default null)
returns table (
  delivery_id uuid,
  push_endpoint text, p256dh text, auth_key text,
  title text, body text, target_tab text, notification_id uuid
) language sql security definer set search_path = '' as $$
  with candidate as (
    select n.id nid, s.id sid
    from public.notifications n
    join public.ua_push_subscriptions s on s.user_id = n.user_id
    left join public.reminder_preferences prefs on prefs.user_id = n.user_id
    left join internal.ua_push_deliveries d on d.notification_id = n.id and d.subscription_id = s.id
    where (p_notification_id is null or n.id = p_notification_id)
      and n.read_at is null
      and n.created_at >= s.created_at
      and n.created_at > now() - interval '48 hours'
      and (n.type <> 'message' or coalesce(prefs.message_alerts, true))
      and (
        d.id is null
        or (d.status = 'processing' and d.attempted_at < now() - interval '3 minutes' and d.attempts < 5)
        or (d.status = 'failed' and d.attempted_at < now() - interval '3 minutes' and d.attempts < 5)
      )
    order by n.created_at, n.id
    limit 60
  ), claimed as (
    insert into internal.ua_push_deliveries(notification_id, subscription_id)
    select c.nid, c.sid from candidate c
    on conflict (notification_id, subscription_id) do update
      set attempts = internal.ua_push_deliveries.attempts + 1,
          attempted_at = now(), status = 'processing'
      where internal.ua_push_deliveries.status in ('failed', 'processing')
        and internal.ua_push_deliveries.attempted_at < now() - interval '3 minutes'
        and internal.ua_push_deliveries.attempts < 5
    returning id, notification_id, subscription_id
  )
  select c.id, s.endpoint, s.p256dh, s.auth_key, n.title, n.body,
         coalesce(n.link_tab, 'notifications'), n.id
  from claimed c
  join public.notifications n on n.id = c.notification_id
  join public.ua_push_subscriptions s on s.id = c.subscription_id;
$$;

create or replace function public.ua_push_finish(p_delivery_id uuid, p_success boolean, p_status_code integer default null, p_error text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare target_id uuid;
begin
  update internal.ua_push_deliveries d
  set status = case when p_success then 'sent' else 'failed' end,
      status_code = p_status_code,
      last_error = left(coalesce(p_error, ''), 240)
  where d.id = p_delivery_id
  returning d.subscription_id into target_id;
  if p_status_code in (404, 410) and target_id is not null then
    delete from public.ua_push_subscriptions where id = target_id;
  end if;
end;
$$;

revoke all on function public.ua_push_authorize_worker(text) from public, anon, authenticated;
revoke all on function public.ua_push_vapid_keys() from public, anon, authenticated;
revoke all on function public.ua_push_initialize_vapid(text, text) from public, anon, authenticated;
revoke all on function public.ua_push_claim(uuid) from public, anon, authenticated;
revoke all on function public.ua_push_finish(uuid, boolean, integer, text) from public, anon, authenticated;

grant execute on function public.ua_push_authorize_worker(text) to service_role;
grant execute on function public.ua_push_vapid_keys() to service_role;
grant execute on function public.ua_push_initialize_vapid(text, text) to service_role;
grant execute on function public.ua_push_claim(uuid) to service_role;
grant execute on function public.ua_push_finish(uuid, boolean, integer, text) to service_role;
