-- Undefined Athletics: one-time, consent-based coach invitation links.
-- Tokens live only in links; the database stores SHA-256 hashes.
create table if not exists public.coach_invites (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  redeemed_at timestamptz,
  redeemed_by uuid references public.profiles(id) on delete set null,
  constraint coach_invites_expiry_check check (expires_at > created_at)
);
create index if not exists coach_invites_coach_created_idx on public.coach_invites (coach_id, created_at desc);
alter table public.coach_invites enable row level security;
revoke all on public.coach_invites from public, anon, authenticated;

create or replace function public.create_coach_invite()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := auth.uid();
  token text;
begin
  if actor_id is null or not exists (
    select 1 from public.profiles p
    where p.id = actor_id and p.role = 'coach' and p.status = 'active'
  ) then
    raise exception 'Davet bağlantısını yalnızca aktif koçlar oluşturabilir.';
  end if;

  if (select count(*) from public.coach_invites i
      where i.coach_id = actor_id and i.redeemed_at is null and i.expires_at > now()) >= 50 then
    raise exception 'Çok fazla açık davetin var. Önce mevcut davetleri kullan veya sürelerinin dolmasını bekle.';
  end if;

  token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.coach_invites (coach_id, token_hash)
  values (actor_id, encode(extensions.digest(decode(token, 'hex'), 'sha256'), 'hex'));
  return token;
end;
$$;

create or replace function public.preview_coach_invite(invite_token text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized text := lower(btrim(coalesce(invite_token, '')));
  coach_name text;
begin
  if auth.uid() is null then
    raise exception 'Devam etmek için giriş yapmalısın.';
  end if;
  if normalized !~ '^[0-9a-f]{48}$' then
    raise exception 'Davet bağlantısı geçersiz.';
  end if;

  select coalesce(nullif(btrim(p.full_name), ''), 'Undefined Athletics Koçu')
    into coach_name
  from public.coach_invites i
  join public.profiles p on p.id = i.coach_id
  where i.token_hash = encode(extensions.digest(decode(normalized, 'hex'), 'sha256'), 'hex')
    and i.redeemed_at is null
    and i.expires_at > now()
    and p.role = 'coach'
    and p.status = 'active'
  limit 1;

  if coach_name is null then
    raise exception 'Davet kullanılmış veya süresi dolmuş. Koçundan yeni bağlantı iste.';
  end if;
  return coach_name;
end;
$$;

create or replace function public.accept_coach_invite(invite_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := auth.uid();
  normalized text := lower(btrim(coalesce(invite_token, '')));
  invitation_id uuid;
  inviter_id uuid;
begin
  if actor_id is null or not exists (
    select 1 from public.profiles p
    where p.id = actor_id and p.role = 'athlete' and p.status = 'active'
  ) then
    raise exception 'Bu davet yalnızca aktif sporcu hesapları içindir.';
  end if;

  if normalized !~ '^[0-9a-f]{48}$' then
    raise exception 'Davet bağlantısı geçersiz.';
  end if;

  select i.id, i.coach_id into invitation_id, inviter_id
  from public.coach_invites i
  where i.token_hash = encode(extensions.digest(decode(normalized, 'hex'), 'sha256'), 'hex')
    and i.redeemed_at is null
    and i.expires_at > now()
  for update;

  if invitation_id is null then
    raise exception 'Davet kullanılmış veya süresi dolmuş. Koçundan yeni bağlantı iste.';
  end if;

  if inviter_id = actor_id or not exists (
    select 1 from public.profiles p
    where p.id = inviter_id and p.role = 'coach' and p.status = 'active'
  ) then
    raise exception 'Koç hesabı artık davet kabul etmiyor.';
  end if;

  insert into public.athlete_coaches (coach_id, athlete_id)
  values (inviter_id, actor_id)
  on conflict (coach_id, athlete_id) do nothing;

  update public.coach_invites
  set redeemed_at = now(), redeemed_by = actor_id
  where id = invitation_id;
end;
$$;

revoke all on function public.create_coach_invite() from public, anon;
revoke all on function public.preview_coach_invite(text) from public, anon;
revoke all on function public.accept_coach_invite(text) from public, anon;
grant execute on function public.create_coach_invite() to authenticated;
grant execute on function public.preview_coach_invite(text) to authenticated;
grant execute on function public.accept_coach_invite(text) to authenticated;
