
-- Undefined Athletics / private 1:1 online coaching sales.
-- Completely independent from third-party trainers' software subscriptions.
-- No card processing or automatic payment. Only the founder can verify bank transfers.
create table if not exists public.ua_student_coaching_requests (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  coach_id uuid not null references public.profiles(id),
  plan_code text not null check(plan_code in ('month1','month3','month6','month12')),
  duration_months integer not null check(duration_months in (1,3,6,12)),
  amount_try integer not null check(amount_try in (3000,8000,15500,28000)),
  applicant_name text not null check(char_length(applicant_name) between 2 and 100),
  whatsapp_phone text not null check(whatsapp_phone ~ '^[0-9]{10,15}$'),
  training_experience text not null check(training_experience in ('beginner','intermediate','advanced')),
  goal text not null check(char_length(goal) between 5 and 500),
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  constraint ua_personal_coaching_tier_price check(
     (plan_code='month1' and duration_months=1 and amount_try=3000) or
     (plan_code='month3' and duration_months=3 and amount_try=8000) or
     (plan_code='month6' and duration_months=6 and amount_try=15500) or
     (plan_code='month12' and duration_months=12 and amount_try=28000)
  ),
  constraint ua_personal_coaching_review check(
      (status='pending' and reviewed_at is null and reviewed_by is null)
      or (status<>'pending' and reviewed_at is not null and reviewed_by is not null)
  )
);
create unique index if not exists ua_student_coaching_one_pending
  on public.ua_student_coaching_requests(athlete_id) where status='pending';
create index if not exists ua_student_coaching_coach_status_created
  on public.ua_student_coaching_requests(coach_id,status,created_at desc);
alter table public.ua_student_coaching_requests enable row level security;
revoke all on public.ua_student_coaching_requests from public,anon,authenticated;
grant select on public.ua_student_coaching_requests to authenticated;
create policy ua_personal_requests_self on public.ua_student_coaching_requests
  for select to authenticated using(athlete_id=(select auth.uid()));

create table if not exists public.ua_student_coaching_enrollments (
  athlete_id uuid primary key references public.profiles(id) on delete cascade,
  coach_id uuid not null references public.profiles(id),
  plan_code text not null check(plan_code in ('month1','month3','month6','month12')),
  started_at timestamptz not null default now(),
  ends_at timestamptz not null,
  last_request_id uuid not null references public.ua_student_coaching_requests(id),
  updated_at timestamptz not null default now(),
  check(ends_at>started_at)
);
alter table public.ua_student_coaching_enrollments enable row level security;
revoke all on public.ua_student_coaching_enrollments from public,anon,authenticated;
grant select on public.ua_student_coaching_enrollments to authenticated;
create policy ua_personal_enrollments_self on public.ua_student_coaching_enrollments
  for select to authenticated using(athlete_id=(select auth.uid()));

create or replace function public.ua_request_student_coaching(
 p_plan text, p_name text, p_phone text, p_experience text, p_goal text
) returns uuid language plpgsql security definer set search_path=''
as $$
declare actor uuid:=auth.uid(); founder uuid; price integer; months integer;
        normalized_name text; normalized_phone text; normalized_goal text; req_id uuid;
begin
 if actor is null or not exists(
   select 1 from public.profiles p where p.id=actor and p.role='athlete' and p.status='active'
 ) then raise exception 'Başvuru için aktif bir öğrenci hesabıyla giriş yapmalısın.'; end if;
 select a.user_id into founder from internal.ua_platform_admins a
 join public.profiles p on p.id=a.user_id and p.role='coach' and p.status='active'
 order by a.user_id limit 1;
 if founder is null then raise exception 'Online koçluk başvuruları şu anda alınamıyor.'; end if;
 if exists(select 1 from public.athlete_coaches ac where ac.athlete_id=actor and ac.coach_id<>founder) then
   raise exception 'Başka bir antrenöre bağlı hesabın için bu koçluk paketine başvuramazsın.';
 end if;
 price:=case p_plan when 'month1' then 3000 when 'month3' then 8000
   when 'month6' then 15500 when 'month12' then 28000 else null end;
 months:=case p_plan when 'month1' then 1 when 'month3' then 3
   when 'month6' then 6 when 'month12' then 12 else null end;
 if price is null then raise exception 'Geçersiz koçluk paketi.'; end if;
 normalized_name:=btrim(coalesce(p_name,''));
 normalized_phone:=regexp_replace(coalesce(p_phone,''),'[^0-9]','','g');
 normalized_goal:=btrim(coalesce(p_goal,''));
 if char_length(normalized_name) not between 2 and 100 then
   raise exception 'Ad soyad 2-100 karakter olmalıdır.'; end if;
 if char_length(normalized_phone) not between 10 and 15 then
   raise exception 'WhatsApp numaranı ülke koduyla yaz.'; end if;
 if p_experience not in ('beginner','intermediate','advanced') then
   raise exception 'Antrenman seviyeni seç.'; end if;
 if char_length(normalized_goal) not between 5 and 500 then
   raise exception 'Hedefini 5-500 karakter arasında yaz.'; end if;
 insert into public.ua_student_coaching_requests(
   athlete_id,coach_id,plan_code,duration_months,amount_try,
   applicant_name,whatsapp_phone,training_experience,goal
 ) values(actor,founder,p_plan,months,price,normalized_name,
          normalized_phone,p_experience,normalized_goal)
 on conflict(athlete_id) where status='pending'
 do update set plan_code=excluded.plan_code,duration_months=excluded.duration_months,
   amount_try=excluded.amount_try,applicant_name=excluded.applicant_name,
   whatsapp_phone=excluded.whatsapp_phone,
   training_experience=excluded.training_experience,goal=excluded.goal,
   created_at=now()
 returning id into req_id;
 return req_id;
end; $$;
revoke all on function public.ua_request_student_coaching(text,text,text,text,text) from public,anon;
grant execute on function public.ua_request_student_coaching(text,text,text,text,text) to authenticated;

create or replace function public.ua_admin_student_coaching_queue()
 returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare result jsonb;
begin
 if not public.ua_is_platform_admin() then raise exception 'Yalnızca platform yöneticisi erişebilir.'; end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb)
 into result from (
   select r.id,r.athlete_id,r.coach_id,r.applicant_name,r.whatsapp_phone,
     r.plan_code,r.duration_months,r.amount_try,r.training_experience,r.goal,
     r.status,r.created_at,r.reviewed_at,p.email,
     e.plan_code as current_plan,e.ends_at as current_ends_at
   from public.ua_student_coaching_requests r
   join public.profiles p on p.id=r.athlete_id
   left join public.ua_student_coaching_enrollments e on e.athlete_id=r.athlete_id
   where r.coach_id=auth.uid()
   order by r.created_at desc limit 100
 ) x;
 return result;
end; $$;
revoke all on function public.ua_admin_student_coaching_queue() from public,anon;
grant execute on function public.ua_admin_student_coaching_queue() to authenticated;

create or replace function public.ua_admin_review_student_coaching(p_request uuid,p_approve boolean)
returns text language plpgsql security definer set search_path=''
as $$
declare rec public.ua_student_coaching_requests%rowtype;
 previous_start timestamptz; previous_end timestamptz; new_start timestamptz; new_end timestamptz;
begin
 if not public.ua_is_platform_admin() then
   raise exception 'Yalnızca platform yöneticisi ödeme onaylayabilir.'; end if;
 select * into rec from public.ua_student_coaching_requests
   where id=p_request and coach_id=auth.uid() for update;
 if rec.id is null or rec.status<>'pending' then
   raise exception 'Onay bekleyen başvuru bulunamadı.'; end if;
 if p_approve then
   if not exists(select 1 from public.profiles p
                 where p.id=rec.athlete_id and p.role='athlete' and p.status='active') then
     raise exception 'Öğrenci hesabı aktif değil.'; end if;
   if exists(select 1 from public.athlete_coaches ac
             where ac.athlete_id=rec.athlete_id and ac.coach_id<>rec.coach_id) then
     raise exception 'Öğrenci başka bir koçun ekibine bağlı; onay verilmedi.'; end if;
   insert into public.athlete_coaches(coach_id,athlete_id)
     values(rec.coach_id,rec.athlete_id)
     on conflict(coach_id,athlete_id) do nothing;
   select e.started_at,e.ends_at into previous_start,previous_end
     from public.ua_student_coaching_enrollments e
     where e.athlete_id=rec.athlete_id for update;
   new_start:=case when previous_end>now() then previous_start else now() end;
   new_end:=greatest(now(),coalesce(previous_end,now()))
     + make_interval(months=>rec.duration_months);
   insert into public.ua_student_coaching_enrollments(
      athlete_id,coach_id,plan_code,started_at,ends_at,last_request_id
   ) values(rec.athlete_id,rec.coach_id,rec.plan_code,new_start,new_end,rec.id)
   on conflict(athlete_id) do update
     set plan_code=excluded.plan_code,coach_id=excluded.coach_id,
       started_at=excluded.started_at,ends_at=excluded.ends_at,
       last_request_id=excluded.last_request_id,updated_at=now();
 end if;
 update public.ua_student_coaching_requests
   set status=case when p_approve then 'approved' else 'rejected' end,
   reviewed_at=now(),reviewed_by=auth.uid()
 where id=rec.id;
 insert into public.notifications(user_id,actor_id,type,title,body,link_tab)
 values(rec.athlete_id,auth.uid(),'student_coaching',
   case when p_approve then 'Online koçluk paketin aktif!' else 'Koçluk başvurun değerlendirildi' end,
   case when p_approve then
    'Undefined Athletics '||rec.duration_months||' aylık online koçluk paketin açıldı.'
   else 'Başvurun onaylanmadı. Detaylar için WhatsApp üzerinden iletişime geçebilirsin.' end,
   'coaching');
 return case when p_approve then 'approved' else 'rejected' end;
end; $$;
revoke all on function public.ua_admin_review_student_coaching(uuid,boolean) from public,anon;
grant execute on function public.ua_admin_review_student_coaching(uuid,boolean) to authenticated;

create or replace function internal.ua_new_student_coaching_request_notification()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if new.status='pending' then
  insert into public.notifications(user_id,actor_id,type,title,body,link_tab)
  values(new.coach_id,new.athlete_id,'student_coaching_request',
    'Yeni online koçluk başvurusu',
    new.applicant_name||' · '||new.duration_months||' aylık paket başvurusu.',
    'billing');
 end if;
 return new;
end; $$;
drop trigger if exists ua_student_coaching_request_notify on public.ua_student_coaching_requests;
create trigger ua_student_coaching_request_notify
after insert or update of plan_code,whatsapp_phone,goal on public.ua_student_coaching_requests
for each row execute function internal.ua_new_student_coaching_request_notification();
