
-- UA Coach SaaS: 3-day trial, 3/10/25 seats and manual payment approval.
create schema if not exists internal;
create table if not exists internal.ua_platform_admins(user_id uuid primary key references auth.users(id) on delete cascade);
revoke all on internal.ua_platform_admins from public,anon,authenticated;
insert into internal.ua_platform_admins(user_id)
select id from public.profiles where id='f8ed8aa4-3d08-4e2b-93cb-ce3cd13a0be0'::uuid
and role='coach' and lower(email)='erenalbayrakk@icloud.com' on conflict do nothing;
create table if not exists internal.ua_trial_role_permits(user_id uuid primary key references auth.users(id) on delete cascade);
revoke all on internal.ua_trial_role_permits from public,anon,authenticated;

create table if not exists public.ua_coach_subscriptions(
 coach_id uuid primary key references public.profiles(id) on delete cascade,
 plan_code text not null check(plan_code in ('trial','starter','pro','elite','founder')),
 student_limit integer not null check(student_limit between 1 and 100000),
 started_at timestamptz not null default now(),
 ends_at timestamptz,
 updated_at timestamptz not null default now(),
 check ((plan_code='founder' and ends_at is null) or (plan_code<>'founder' and ends_at is not null))
);
alter table public.ua_coach_subscriptions enable row level security;
revoke all on public.ua_coach_subscriptions from public,anon,authenticated;
grant select on public.ua_coach_subscriptions to authenticated;
create policy ua_subscriptions_self on public.ua_coach_subscriptions for select to authenticated using(coach_id=(select auth.uid()));
insert into public.ua_coach_subscriptions(coach_id,plan_code,student_limit,ends_at)
select id,'founder',100000,null from public.profiles where role='coach'
on conflict do nothing;

create table if not exists public.ua_coach_payment_requests(
 id uuid primary key default gen_random_uuid(),
 coach_id uuid not null references public.profiles(id) on delete cascade,
 plan_code text not null check(plan_code in ('starter','pro','elite')),
 amount_try integer not null check(amount_try in (249,499,899)),
 whatsapp_phone text not null check(whatsapp_phone ~ '^[0-9]{10,15}$'),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id),
 check ((status='pending' and reviewed_at is null and reviewed_by is null) or
        (status<>'pending' and reviewed_at is not null and reviewed_by is not null))
);
create index if not exists ua_payment_coach_idx on public.ua_coach_payment_requests(coach_id,created_at desc);
create unique index if not exists ua_payment_single_pending on public.ua_coach_payment_requests(coach_id) where status='pending';
alter table public.ua_coach_payment_requests enable row level security;
revoke all on public.ua_coach_payment_requests from public,anon,authenticated;
grant select on public.ua_coach_payment_requests to authenticated;
create policy ua_payments_self on public.ua_coach_payment_requests for select to authenticated using(coach_id=(select auth.uid()));

create or replace function public.ua_is_platform_admin() returns boolean language sql stable security definer set search_path=''
as $$select auth.uid() is not null and exists(select 1 from internal.ua_platform_admins a where a.user_id=auth.uid());$$;
revoke all on function public.ua_is_platform_admin() from public,anon;
grant execute on function public.ua_is_platform_admin() to authenticated;

create or replace function internal.ua_coach_valid(c uuid) returns boolean language sql stable security definer set search_path=''
as $$select exists(select 1 from public.ua_coach_subscriptions s join public.profiles p on p.id=s.coach_id
where s.coach_id=c and p.role='coach' and p.status='active' and (s.plan_code='founder' or s.ends_at>now()));$$;
revoke all on function internal.ua_coach_valid(uuid) from public,anon,authenticated;

create or replace function internal.ua_seat_guard() returns trigger language plpgsql security definer set search_path=''
as $$
declare quota integer; expiration timestamptz; tier text; used integer;
begin
 if exists(select 1 from public.athlete_coaches a where a.coach_id=new.coach_id and a.athlete_id=new.athlete_id) then return new; end if;
 select student_limit,ends_at,plan_code into quota,expiration,tier from public.ua_coach_subscriptions
 where coach_id=new.coach_id for update;
 if quota is null or (tier<>'founder' and expiration<=now()) then
   raise exception 'Koçluk aboneliği sona erdi. Paketi yenile.';
 end if;
 select count(*) into used from public.athlete_coaches where coach_id=new.coach_id;
 if used>=quota then raise exception 'Öğrenci limitine ulaştın. Paketi yükselt.'; end if;
 return new;
end; $$;
create trigger ua_seat_guard before insert on public.athlete_coaches for each row execute function internal.ua_seat_guard();

create or replace function internal.ua_program_guard() returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if auth.uid() is not null and (new.coach_id is distinct from auth.uid() or not internal.ua_coach_valid(new.coach_id)) then
  raise exception 'Koçluk aboneliğin sona erdi. Program düzenlemek için paketi yenile.';
 end if;
 return new;
end; $$;
create trigger ua_training_subscription_guard before insert or update on public.training_plans for each row execute function internal.ua_program_guard();
create trigger ua_nutrition_subscription_guard before insert or update on public.nutrition_plans for each row execute function internal.ua_program_guard();

-- Preserve old profile-update protection; allow only atomic permissioned trial conversion.
create or replace function public.prevent_profile_role_escalation()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if auth.uid() is null then
  if session_user='supabase_auth_admin' and new.role is not distinct from old.role
    and new.id is not distinct from old.id and new.created_at is not distinct from old.created_at then
    new.updated_at:=now(); return new;
  end if;
  if session_user in ('postgres','supabase_admin')
    and nullif(current_setting('request.jwt.claim.sub',true),'') is null
    and nullif(current_setting('request.jwt.claim.role',true),'') is null
    and (nullif(current_setting('request.jwt.claims',true),'') is null
      or btrim(current_setting('request.jwt.claims',true))='{}') then
      new.updated_at:=now(); return new;
  end if;
  raise exception 'Yetkisiz bağlamda profil güncellenemez.';
 end if;
 if new.role is distinct from old.role and not
    (old.role='athlete' and new.role='coach' and old.id=auth.uid()
     and exists(select 1 from internal.ua_trial_role_permits where user_id=old.id)) then
    raise exception 'Rol bilgisi istemci üzerinden değiştirilemez.';
 end if;
 if new.id is distinct from old.id or new.created_at is distinct from old.created_at then
   raise exception 'Profil kimlik alanları değiştirilemez.';
 end if;
 if new.email is distinct from old.email then
   raise exception 'E-posta adresi doğrudan profil üzerinden değiştirilemez.';
 end if;
 if auth.uid()=old.id and old.role is distinct from 'coach' then
  if new.status is distinct from old.status or new.start_date is distinct from old.start_date
   or new.daily_step_target is distinct from old.daily_step_target
   or new.daily_cardio_target_min is distinct from old.daily_cardio_target_min
   or new.daily_water_target_l is distinct from old.daily_water_target_l then
    raise exception 'Durum ve koç tarafından belirlenen günlük hedefler sporcu tarafından değiştirilemez.';
  end if;
 elsif auth.uid()<>old.id and not public.is_assigned_athlete(old.id) then
  raise exception 'Bu profili güncelleme yetkiniz yok.';
 end if;
 new.updated_at:=now(); return new;
end; $$;

create or replace function public.ua_start_coach_trial() returns timestamptz
language plpgsql security definer set search_path=''
as $$
declare actor uuid:=auth.uid(); expiry timestamptz:=now()+interval '3 days';
begin
 if actor is null or not exists(select 1 from public.profiles where id=actor and role='athlete' and status='active') then
  raise exception 'Ücretsiz deneme için aktif sporcu hesabıyla giriş yapmalısın.';
 end if;
 if exists(select 1 from public.athlete_coaches where athlete_id=actor) then
  raise exception 'Mevcut koçuna bağlı sporcu hesabı antrenör hesabına dönüştürülemez.';
 end if;
 if exists(select 1 from public.ua_coach_subscriptions where coach_id=actor) then
  raise exception 'Ücretsiz deneme yalnızca bir kez kullanılabilir.';
 end if;
 insert into public.ua_coach_subscriptions(coach_id,plan_code,student_limit,ends_at)
 values(actor,'trial',2,expiry);
 insert into internal.ua_trial_role_permits(user_id) values(actor);
 update public.profiles set role='coach' where id=actor and role='athlete';
 delete from internal.ua_trial_role_permits where user_id=actor;
 return expiry;
end; $$;
revoke all on function public.ua_start_coach_trial() from public,anon;
grant execute on function public.ua_start_coach_trial() to authenticated;

create or replace function public.ua_request_coach_plan(p_plan text,p_phone text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare actor uuid:=auth.uid(); price integer; phone text; request_id uuid;
begin
 if actor is null or not exists(select 1 from public.profiles where id=actor and role='coach' and status='active') then
  raise exception 'Paket talebi için aktif koç hesabı gerekli.';
 end if;
 price:=case p_plan when 'starter' then 249 when 'pro' then 499 when 'elite' then 899 else null end;
 if price is null then raise exception 'Geçersiz paket.'; end if;
 phone:=regexp_replace(coalesce(p_phone,''),'[^0-9]','','g');
 if length(phone)<10 or length(phone)>15 then raise exception 'WhatsApp numaranı ülke koduyla gir.'; end if;
 insert into public.ua_coach_payment_requests(coach_id,plan_code,amount_try,whatsapp_phone)
 values(actor,p_plan,price,phone)
 on conflict(coach_id) where status='pending'
 do update set plan_code=excluded.plan_code,amount_try=excluded.amount_try,whatsapp_phone=excluded.whatsapp_phone,created_at=now()
 returning id into request_id;
 return request_id;
end; $$;
revoke all on function public.ua_request_coach_plan(text,text) from public,anon;
grant execute on function public.ua_request_coach_plan(text,text) to authenticated;

create or replace function public.ua_admin_payment_queue() returns jsonb
language plpgsql stable security definer set search_path=''
as $$
declare result jsonb;
begin
 if not public.ua_is_platform_admin() then raise exception 'Yönetici yetkisi gerekli.'; end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) into result from
 (select r.id,r.coach_id,r.plan_code,r.amount_try,r.whatsapp_phone,r.status,r.created_at,r.reviewed_at,
 p.full_name,p.email,s.plan_code as current_plan,s.ends_at as current_ends_at
 from public.ua_coach_payment_requests r join public.profiles p on p.id=r.coach_id
 left join public.ua_coach_subscriptions s on s.coach_id=r.coach_id
 order by r.created_at desc limit 100) x;
 return result;
end; $$;
revoke all on function public.ua_admin_payment_queue() from public,anon;
grant execute on function public.ua_admin_payment_queue() to authenticated;

create or replace function public.ua_admin_review_payment(p_request uuid,p_approve boolean)
returns text language plpgsql security definer set search_path=''
as $$
declare request_row public.ua_coach_payment_requests%rowtype;
 quota integer; current_plan text; current_end timestamptz; start_time timestamptz; used integer;
begin
 if not public.ua_is_platform_admin() then raise exception 'Yönetici yetkisi gerekli.'; end if;
 select * into request_row from public.ua_coach_payment_requests where id=p_request for update;
 if request_row.id is null or request_row.status<>'pending' then raise exception 'Bekleyen talep bulunamadı.'; end if;
 if p_approve then
   quota:=case request_row.plan_code when 'starter' then 3 when 'pro' then 10 when 'elite' then 25 end;
   select count(*) into used from public.athlete_coaches where coach_id=request_row.coach_id;
   if used>quota then raise exception 'Mevcut öğrenciler bu paketin limitinden fazla.'; end if;
   select plan_code,ends_at into current_plan,current_end from public.ua_coach_subscriptions
    where coach_id=request_row.coach_id for update;
   start_time:=case when current_plan=request_row.plan_code and current_end>now() then current_end else now() end;
   insert into public.ua_coach_subscriptions(coach_id,plan_code,student_limit,started_at,ends_at,updated_at)
   values(request_row.coach_id,request_row.plan_code,quota,now(),start_time+interval '1 month',now())
   on conflict(coach_id) do update set plan_code=excluded.plan_code,student_limit=excluded.student_limit,
   started_at=excluded.started_at,ends_at=excluded.ends_at,updated_at=now();
 end if;
 update public.ua_coach_payment_requests set
  status=case when p_approve then 'approved' else 'rejected' end,
  reviewed_at=now(),reviewed_by=auth.uid() where id=request_row.id;
 insert into public.notifications(user_id,actor_id,type,title,body,link_tab)
 values(request_row.coach_id,auth.uid(),'coach_billing',
 case when p_approve then 'Koçluk paketin aktif!' else 'Paket talebin değerlendirildi' end,
 case when p_approve then 'Undefined Athletics '||upper(request_row.plan_code)||' paketin açıldı.'
 else 'Paket talebin onaylanmadı. Yönetimle görüşebilirsin.' end,'overview');
 return case when p_approve then 'approved' else 'rejected' end;
end; $$;
revoke all on function public.ua_admin_review_payment(uuid,boolean) from public,anon;
grant execute on function public.ua_admin_review_payment(uuid,boolean) to authenticated;


-- Founder account never downgrades to a paid plan.
create or replace function public.ua_request_coach_plan(p_plan text,p_phone text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare actor uuid:=auth.uid(); price integer; phone text; request_id uuid;
begin
 if actor is null or not exists(select 1 from public.profiles where id=actor and role='coach' and status='active') then
  raise exception 'Paket talebi için aktif koç hesabı gerekli.';
 end if;
 if exists(select 1 from public.ua_coach_subscriptions where coach_id=actor and plan_code='founder') then
  raise exception 'Kurucu hesabı süresiz ve sınırsızdır; paket satın alma gerektirmez.';
 end if;
 price:=case p_plan when 'starter' then 249 when 'pro' then 499 when 'elite' then 899 else null end;
 if price is null then raise exception 'Geçersiz paket.'; end if;
 phone:=regexp_replace(coalesce(p_phone,''),'[^0-9]','','g');
 if length(phone)<10 or length(phone)>15 then raise exception 'WhatsApp numaranı ülke koduyla gir.'; end if;
 insert into public.ua_coach_payment_requests(coach_id,plan_code,amount_try,whatsapp_phone)
 values(actor,p_plan,price,phone)
 on conflict(coach_id) where status='pending'
 do update set plan_code=excluded.plan_code,amount_try=excluded.amount_try,whatsapp_phone=excluded.whatsapp_phone,created_at=now()
 returning id into request_id;
 return request_id;
end; $$;
revoke all on function public.ua_request_coach_plan(text,text) from public,anon;
grant execute on function public.ua_request_coach_plan(text,text) to authenticated;

-- Tell the founder when a trainer creates or changes an application.
create or replace function internal.ua_new_coach_payment_notification()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if new.status='pending' then
   insert into public.notifications(user_id,actor_id,type,title,body,link_tab)
   select a.user_id,new.coach_id,'coach_billing_request','Yeni koç paketi talebi',
   'Yeni '||upper(new.plan_code)||' koç paketi başvurusu. Abonelik bölümünden kontrol et.','billing'
   from internal.ua_platform_admins a;
 end if;
 return new;
end; $$;
drop trigger if exists ua_new_coach_payment_notification on public.ua_coach_payment_requests;
create trigger ua_new_coach_payment_notification
after insert or update of plan_code,whatsapp_phone on public.ua_coach_payment_requests
for each row execute function internal.ua_new_coach_payment_notification();
