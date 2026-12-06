-- PT appointments: coach-created sessions are approved, athlete requests need coach review.
create table if not exists public.ua_pt_appointments (
 id uuid primary key default gen_random_uuid(),
 coach_id uuid not null references public.profiles(id) on delete cascade,
 athlete_id uuid not null references public.profiles(id) on delete cascade,
 created_by uuid not null references public.profiles(id),
 starts_at timestamptz not null,
 ends_at timestamptz not null,
 status text not null check (status in ('pending','approved','rejected','cancelled','completed')),
 notes text not null default '',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 reviewed_at timestamptz,
 constraint ua_pt_valid_times check (ends_at > starts_at and ends_at <= starts_at + interval '4 hours'),
 constraint ua_pt_note_size check (char_length(notes) <= 500)
);
create index if not exists ua_pt_coach_starts on public.ua_pt_appointments(coach_id,starts_at);
create index if not exists ua_pt_athlete_starts on public.ua_pt_appointments(athlete_id,starts_at);
alter table public.ua_pt_appointments enable row level security;
drop policy if exists ua_pt_see_own on public.ua_pt_appointments;
create policy ua_pt_see_own on public.ua_pt_appointments for select to authenticated
 using ((select auth.uid()) = coach_id or (select auth.uid()) = athlete_id);
revoke all on public.ua_pt_appointments from anon, authenticated;
grant select on public.ua_pt_appointments to authenticated;

-- All mutations pass through checked operations; clients cannot forge status.
create or replace function public.ua_pt_book(p_coach uuid,p_athlete uuid,p_start timestamptz,p_end timestamptz,p_notes text default '')
returns uuid language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid(); new_id uuid; desired text;
begin
 if actor is null then raise exception 'Giriş yapmalısın'; end if;
 if actor <> p_coach and actor <> p_athlete then raise exception 'Yetkisiz işlem'; end if;
 if p_start is null or p_end is null or p_start < now() or p_end <= p_start or p_end > p_start + interval '4 hours' then
  raise exception 'Geçerli bir gelecek tarih ve süre seç';
 end if;
 if char_length(coalesce(p_notes,'')) > 500 then raise exception 'Not çok uzun'; end if;
 if not exists (select 1 from public.athlete_coaches where coach_id=p_coach and athlete_id=p_athlete) then
  raise exception 'Koç ve öğrenci bağlantısı bulunamadı';
 end if;
 if not exists(select 1 from public.profiles where id=p_coach and role='coach')
 or not exists(select 1 from public.profiles where id=p_athlete and role='athlete') then
  raise exception 'Geçersiz koç/öğrenci rolü';
 end if;
 desired := case when actor=p_coach then 'approved' else 'pending' end;
 if desired='approved' then
  perform pg_advisory_xact_lock(hashtextextended(p_coach::text, 1729));
  if exists(select 1 from public.ua_pt_appointments where coach_id=p_coach and status='approved' and starts_at<p_end and ends_at>p_start) then
   raise exception 'Bu saat koç takviminde dolu';
  end if;
 end if;
 insert into public.ua_pt_appointments(coach_id,athlete_id,created_by,starts_at,ends_at,status,notes)
 values(p_coach,p_athlete,actor,p_start,p_end,desired,coalesce(p_notes,'')) returning id into new_id;
 return new_id;
end; $$;

create or replace function public.ua_pt_review(p_id uuid,p_approve boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare ap public.ua_pt_appointments%rowtype;
begin
 if auth.uid() is null then raise exception 'Giriş yapmalısın'; end if;
 select * into ap from public.ua_pt_appointments where id=p_id for update;
 if not found or ap.coach_id <> auth.uid() or ap.status <> 'pending' then raise exception 'Talep bulunamadı veya işlem yapılamıyor'; end if;
 if p_approve and ap.starts_at < now() then raise exception 'Geçmiş randevu onaylanamaz'; end if;
 if not exists(select 1 from public.athlete_coaches where coach_id=ap.coach_id and athlete_id=ap.athlete_id) then
  raise exception 'Koç ve öğrenci artık bağlı değil';
 end if;
 if p_approve then
  perform pg_advisory_xact_lock(hashtextextended(ap.coach_id::text, 1729));
  if exists(select 1 from public.ua_pt_appointments where id<>p_id and coach_id=ap.coach_id
   and status='approved' and starts_at<ap.ends_at and ends_at>ap.starts_at) then
   raise exception 'Bu saat koç takviminde dolu';
  end if;
 end if;
 update public.ua_pt_appointments set status=case when p_approve then 'approved' else 'rejected' end,
 reviewed_at=now(),updated_at=now() where id=p_id;
end; $$;

create or replace function public.ua_pt_cancel(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare ap public.ua_pt_appointments%rowtype;
begin
 if auth.uid() is null then raise exception 'Giriş yapmalısın'; end if;
 select * into ap from public.ua_pt_appointments where id=p_id for update;
 if not found or (ap.coach_id<>auth.uid() and ap.athlete_id<>auth.uid()) then raise exception 'Yetkisiz işlem'; end if;
 if ap.status not in ('approved','pending') or ap.starts_at < now() then raise exception 'Bu randevu iptal edilemez'; end if;
 update public.ua_pt_appointments set status='cancelled',updated_at=now() where id=p_id;
end; $$;

revoke all on function public.ua_pt_book(uuid,uuid,timestamptz,timestamptz,text) from public,anon;
revoke all on function public.ua_pt_review(uuid,boolean) from public,anon;
revoke all on function public.ua_pt_cancel(uuid) from public,anon;
grant execute on function public.ua_pt_book(uuid,uuid,timestamptz,timestamptz,text) to authenticated;
grant execute on function public.ua_pt_review(uuid,boolean) to authenticated;
grant execute on function public.ua_pt_cancel(uuid) to authenticated;
