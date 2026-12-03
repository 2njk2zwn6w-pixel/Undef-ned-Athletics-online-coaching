-- Undefined Athletics: online student coaching has two levels and revised affordable prices.
-- Normal: 3000 / 8500 / 15000 / 25000 TL. Advanced: 4500 / 12000 / 22000 / 38000 TL.
-- This does not touch independent trainer SaaS subscriptions or their students.
alter table public.ua_student_coaching_requests
 add column if not exists coaching_level text not null default 'standard'
 check (coaching_level in ('standard','advanced'));
alter table public.ua_student_coaching_enrollments
 add column if not exists coaching_level text not null default 'standard'
 check (coaching_level in ('standard','advanced'));

alter table public.ua_student_coaching_requests
 drop constraint if exists ua_personal_coaching_tier_price,
 drop constraint if exists ua_student_coaching_requests_amount_try_check;
alter table public.ua_student_coaching_requests
 add constraint ua_personal_coaching_tier_price check (
  (coaching_level='standard' and (
    (plan_code='month1' and duration_months=1 and amount_try=3000) or
    (plan_code='month3' and duration_months=3 and amount_try=8500) or
    (plan_code='month6' and duration_months=6 and amount_try=15000) or
    (plan_code='month12' and duration_months=12 and amount_try=25000)))
  or
  (coaching_level='advanced' and (
    (plan_code='month1' and duration_months=1 and amount_try=4500) or
    (plan_code='month3' and duration_months=3 and amount_try=12000) or
    (plan_code='month6' and duration_months=6 and amount_try=22000) or
    (plan_code='month12' and duration_months=12 and amount_try=38000)))
 ),
 add constraint ua_student_coaching_requests_amount_try_check
 check (amount_try in (3000,8500,15000,25000,4500,12000,22000,38000));

create or replace function public.ua_request_student_coaching_level(
 p_plan text,p_level text,p_name text,p_phone text,p_experience text,p_goal text
) returns uuid language plpgsql security definer set search_path=''
as $$
declare actor uuid:=auth.uid(); founder uuid; price integer; months integer;
 nm text; phone text; target text; request_id uuid;
begin
 if actor is null or not exists (
  select 1 from public.profiles p where p.id=actor and p.role='athlete' and p.status='active'
 ) then raise exception 'Başvuru için aktif öğrenci hesabıyla giriş yap.'; end if;
 select a.user_id into founder from internal.ua_platform_admins a
 join public.profiles p on p.id=a.user_id and p.role='coach' and p.status='active'
 order by a.user_id limit 1;
 if founder is null then raise exception 'Online koçluk başvuruları şu anda alınamıyor.'; end if;
 if exists(select 1 from public.athlete_coaches ac where ac.athlete_id=actor and ac.coach_id<>founder) then
   raise exception 'Başka bir antrenöre bağlı hesabın için bu koçluk paketine başvuramazsın.'; end if;
 if p_level is null or p_level not in ('standard','advanced') then
   raise exception 'Geçersiz koçluk seviyesi.'; end if;
 months:=case p_plan when 'month1' then 1 when 'month3' then 3
   when 'month6' then 6 when 'month12' then 12 else null end;
 price:=case
   when p_level='standard' and p_plan='month1' then 3000
   when p_level='standard' and p_plan='month3' then 8500
   when p_level='standard' and p_plan='month6' then 15000
   when p_level='standard' and p_plan='month12' then 25000
   when p_level='advanced' and p_plan='month1' then 4500
   when p_level='advanced' and p_plan='month3' then 12000
   when p_level='advanced' and p_plan='month6' then 22000
   when p_level='advanced' and p_plan='month12' then 38000
   else null end;
 if price is null or months is null then raise exception 'Geçersiz paket.'; end if;
 nm:=btrim(coalesce(p_name,''));
 phone:=regexp_replace(coalesce(p_phone,''),'[^0-9]','','g');
 target:=btrim(coalesce(p_goal,''));
 if char_length(nm) not between 2 and 100 then raise exception 'Ad soyad 2-100 karakter olmalıdır.'; end if;
 if char_length(phone) not between 10 and 15 then raise exception 'WhatsApp numaranı ülke koduyla gir.'; end if;
 if p_experience is null or p_experience not in ('beginner','intermediate','advanced') then
   raise exception 'Antrenman seviyeni seç.'; end if;
 if char_length(target) not between 5 and 500 then
   raise exception 'Hedefini 5-500 karakter arasında yaz.'; end if;
 insert into public.ua_student_coaching_requests(
  athlete_id,coach_id,plan_code,coaching_level,duration_months,amount_try,
  applicant_name,whatsapp_phone,training_experience,goal
 ) values(actor,founder,p_plan,p_level,months,price,nm,phone,p_experience,target)
 on conflict(athlete_id) where status='pending'
 do update set plan_code=excluded.plan_code,coaching_level=excluded.coaching_level,
   duration_months=excluded.duration_months,amount_try=excluded.amount_try,
   applicant_name=excluded.applicant_name,whatsapp_phone=excluded.whatsapp_phone,
   training_experience=excluded.training_experience,goal=excluded.goal,created_at=now()
 returning id into request_id;
 return request_id;
end; $$;
revoke all on function public.ua_request_student_coaching_level(text,text,text,text,text,text) from public,anon;
grant execute on function public.ua_request_student_coaching_level(text,text,text,text,text,text) to authenticated;

-- Compatibility: cached older clients can still request normal level, never an outdated amount.
create or replace function public.ua_request_student_coaching(
 p_plan text,p_name text,p_phone text,p_experience text,p_goal text
) returns uuid language sql security invoker set search_path=''
as $$ select public.ua_request_student_coaching_level($1,'standard',$2,$3,$4,$5); $$;
revoke all on function public.ua_request_student_coaching(text,text,text,text,text) from public,anon;
grant execute on function public.ua_request_student_coaching(text,text,text,text,text) to authenticated;

-- Reuse the existing payment approval: copy the verified request level into the enrollment.
create or replace function internal.ua_coaching_enrollment_level()
returns trigger language plpgsql security definer set search_path=''
as $$
declare requested_level text;
begin
 select r.coaching_level into requested_level from public.ua_student_coaching_requests r
 where r.id=new.last_request_id and r.athlete_id=new.athlete_id
 and r.coach_id=new.coach_id and r.plan_code=new.plan_code;
 if requested_level is null then raise exception 'Koçluk paketi kaydı doğrulanamadı.'; end if;
 new.coaching_level:=requested_level;
 return new;
end; $$;
drop trigger if exists ua_coaching_enrollment_level on public.ua_student_coaching_enrollments;
create trigger ua_coaching_enrollment_level before insert or update
on public.ua_student_coaching_enrollments
for each row execute function internal.ua_coaching_enrollment_level();

-- Owner queue displays the actual track and exact payment request price.
create or replace function public.ua_admin_student_coaching_queue()
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare q jsonb;
begin
 if not public.ua_is_platform_admin() then raise exception 'Yönetici yetkisi gerekli.'; end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb)
 into q from (
  select r.id,r.athlete_id,r.coach_id,r.applicant_name,r.whatsapp_phone,
   r.plan_code,r.coaching_level,r.duration_months,r.amount_try,
   r.training_experience,r.goal,r.status,r.created_at,r.reviewed_at,p.email,
   e.plan_code as current_plan,e.coaching_level as current_level,
   e.ends_at as current_ends_at
  from public.ua_student_coaching_requests r
  join public.profiles p on p.id=r.athlete_id
  left join public.ua_student_coaching_enrollments e on e.athlete_id=r.athlete_id
  where r.coach_id=auth.uid()
  order by r.created_at desc limit 100
 ) x;
 return q;
end; $$;
revoke all on function public.ua_admin_student_coaching_queue() from public,anon;
grant execute on function public.ua_admin_student_coaching_queue() to authenticated;

create or replace function internal.ua_new_student_coaching_request_notification()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if new.status='pending' then
  insert into public.notifications(user_id,actor_id,type,title,body,link_tab)
  values(new.coach_id,new.athlete_id,'student_coaching_request',
   'Yeni uzaktan eğitim başvurusu',
   new.applicant_name||' · '||
    case when new.coaching_level='advanced' then 'İleri Seviye' else 'Normal' end
    ||' · '||new.duration_months||' ay · '||new.amount_try||' TL.',
   'billing');
 end if;
 return new;
end; $$;
drop trigger if exists ua_student_coaching_request_notify on public.ua_student_coaching_requests;
create trigger ua_student_coaching_request_notify
after insert or update of plan_code,coaching_level,whatsapp_phone,goal
on public.ua_student_coaching_requests
for each row execute function internal.ua_new_student_coaching_request_notification();
