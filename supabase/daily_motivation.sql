-- Owner-only Daily Motivation. Apply this migration before enabling the UI.
create table if not exists public.ua_daily_motivations (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.profiles(id),
 title text not null check (char_length(title) between 3 and 100),
 body text not null check (char_length(body) between 5 and 1500),
 scheduled_at timestamptz not null,
 sent_at timestamptz,
 created_at timestamptz not null default now()
);
create table if not exists internal.ua_daily_motivation_deliveries (
 message_id uuid not null references public.ua_daily_motivations(id) on delete cascade,
 athlete_id uuid not null references public.profiles(id) on delete cascade,
 primary key(message_id,athlete_id)
);
alter table public.ua_daily_motivations enable row level security;
alter table internal.ua_daily_motivation_deliveries enable row level security;
revoke all on public.ua_daily_motivations from public,anon,authenticated;
revoke all on internal.ua_daily_motivation_deliveries from public,anon,authenticated;

create or replace function public.ua_daily_motivation_list()
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'title',m.title,'body',m.body,
  'scheduled_at',m.scheduled_at,'sent_at',m.sent_at,'created_at',m.created_at)
  order by m.created_at desc),'[]'::jsonb)
 from (select * from public.ua_daily_motivations where owner_id=(select auth.uid())
  and public.ua_can_invite_coaches() order by created_at desc limit 50) m;
$$;
create or replace function public.ua_daily_motivation_create(p_title text,p_body text,p_scheduled_at timestamptz default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare new_id uuid; owner uuid:=(select auth.uid());
begin
 if not public.ua_can_invite_coaches() then raise exception 'Yalnızca platform sahibi mesaj gönderebilir'; end if;
 if char_length(btrim(coalesce(p_title,''))) not between 3 and 100
  or char_length(btrim(coalesce(p_body,''))) not between 5 and 1500 then
  raise exception 'Başlık veya mesaj uzunluğu geçersiz'; end if;
 if p_scheduled_at is not null and p_scheduled_at < now()-interval '1 minute' then
  raise exception 'Geçmişe planlama yapılamaz'; end if;
 insert into public.ua_daily_motivations(owner_id,title,body,scheduled_at)
 values(owner,btrim(p_title),btrim(p_body),greatest(coalesce(p_scheduled_at,now()),now()))
 returning id into new_id;
 return new_id;
end; $$;
create or replace function public.ua_daily_motivation_cancel(p_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not public.ua_can_invite_coaches() then raise exception 'Yetkisiz'; end if;
 delete from public.ua_daily_motivations where id=p_id and owner_id=auth.uid() and sent_at is null;
 return found;
end; $$;
-- Service-role only. Schedule via trusted server-side cron; never expose to authenticated clients.
create or replace function public.ua_daily_motivation_dispatch()
returns integer language plpgsql security definer set search_path='' as $$
declare m record; inserted_count integer; total integer:=0;
begin
 for m in select * from public.ua_daily_motivations
  where sent_at is null and scheduled_at<=now() order by scheduled_at for update skip locked loop
  -- The owner must still be the current platform owner.
  if exists(select 1 from internal.ua_coach_invite_owner o
    join public.profiles p on p.id=o.user_id and p.role='coach' and p.status='active'
    where o.user_id=m.owner_id) then
   with eligible as (
    select distinct ac.athlete_id
    from public.athlete_coaches ac
    join public.profiles p on p.id=ac.athlete_id and p.role='athlete' and p.status='active'
    join public.ua_student_coaching_enrollments e on e.athlete_id=ac.athlete_id
      and e.coach_id=m.owner_id and e.started_at<=now() and e.ends_at>now()
    where ac.coach_id=m.owner_id
   ), delivered as (
    insert into internal.ua_daily_motivation_deliveries(message_id,athlete_id)
    select m.id,athlete_id from eligible on conflict do nothing returning athlete_id
   ), alerts as (
    insert into public.notifications(user_id,actor_id,type,title,body,link_tab)
    select athlete_id,m.owner_id,'daily_motivation',m.title,m.body,'notifications'
    from delivered returning id
   ) select count(*) into inserted_count from alerts;
   total:=total+inserted_count;
  end if;
  update public.ua_daily_motivations set sent_at=now() where id=m.id;
 end loop;
 return total;
end; $$;
revoke all on function public.ua_daily_motivation_list() from public,anon;
revoke all on function public.ua_daily_motivation_create(text,text,timestamptz) from public,anon;
revoke all on function public.ua_daily_motivation_cancel(uuid) from public,anon;
revoke all on function public.ua_daily_motivation_dispatch() from public,anon,authenticated;
grant execute on function public.ua_daily_motivation_list() to authenticated;
grant execute on function public.ua_daily_motivation_create(text,text,timestamptz) to authenticated;
grant execute on function public.ua_daily_motivation_cancel(uuid) to authenticated;
grant execute on function public.ua_daily_motivation_dispatch() to service_role;

-- Requires pg_cron extension. This job dispatches due messages once per minute.
select cron.schedule('ua-daily-motivation-dispatch','* * * * *', $$select public.ua_daily_motivation_dispatch();$$);
