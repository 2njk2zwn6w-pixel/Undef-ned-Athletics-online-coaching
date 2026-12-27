-- Form submission notifications are generated server-side, once per form.
alter table public.notifications add column if not exists check_in_id uuid references public.check_ins(id) on delete cascade;
create unique index if not exists notifications_form_submission_unique on public.notifications(check_in_id) where type = 'checkin_submitted';
create or replace function internal.ua_notify_checkin_submission()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status <> 'pending' or (auth.uid() is not null and auth.uid() <> new.athlete_id) then return new; end if;
  insert into public.notifications(user_id,actor_id,type,title,body,link_tab,check_in_id)
  select new.coach_id,new.athlete_id,'checkin_submitted','Yeni Form Check',
         coalesce(nullif(btrim(a.full_name),''),nullif(split_part(a.email,'@',1),''),'Öğrencin') || ' ' || to_char(new.check_in_date,'DD.MM.YYYY') || ' tarihli form kontrolünü gönderdi.',
         'notifications',new.id
  from public.profiles a
  join public.athlete_coaches ac on ac.athlete_id=a.id and ac.coach_id=new.coach_id
  join public.profiles coach on coach.id=ac.coach_id and coach.role='coach' and coach.status='active'
  where a.id=new.athlete_id
  on conflict (check_in_id) where type='checkin_submitted' do nothing;
  return new;
end;
$$;
revoke all on function internal.ua_notify_checkin_submission() from public, anon, authenticated;
drop trigger if exists ua_checkin_submitted_notification on public.check_ins;
create trigger ua_checkin_submitted_notification after insert on public.check_ins for each row execute function internal.ua_notify_checkin_submission();

-- Recover notices for genuinely outstanding submissions, without re-alerting reviewed ones.
insert into public.notifications(user_id,actor_id,type,title,body,link_tab,check_in_id)
select c.coach_id,c.athlete_id,'checkin_submitted','Yeni Form Check',
       coalesce(nullif(btrim(a.full_name),''),nullif(split_part(a.email,'@',1),''),'Öğrencin') || ' ' || to_char(c.check_in_date,'DD.MM.YYYY') || ' tarihli form kontrolünü gönderdi.',
       'notifications',c.id
from public.check_ins c join public.profiles a on a.id=c.athlete_id
join public.athlete_coaches ac on ac.athlete_id=c.athlete_id and ac.coach_id=c.coach_id
join public.profiles coach on coach.id=c.coach_id and coach.role='coach' and coach.status='active'
where c.status='pending' and c.coach_viewed_at is null
on conflict (check_in_id) where type='checkin_submitted' do nothing;

-- Only the server-owned check-in trigger may attach a form to a notification.
alter policy notifications_participant_insert on public.notifications with check (
  actor_id = auth.uid() and check_in_id is null and type <> 'checkin_submitted' and
  (user_id = auth.uid() or public.is_assigned_athlete(user_id) or exists (
    select 1 from public.athlete_coaches ac where ac.athlete_id = auth.uid() and ac.coach_id = notifications.user_id
  ))
);
create or replace function public.restrict_notification_update_to_read_at()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.id is distinct from old.id
     or new.user_id is distinct from old.user_id
     or new.actor_id is distinct from old.actor_id
     or new.type is distinct from old.type
     or new.title is distinct from old.title
     or new.body is distinct from old.body
     or new.link_tab is distinct from old.link_tab
     or new.check_in_id is distinct from old.check_in_id
     or new.created_at is distinct from old.created_at then
    raise exception 'Bildirim içeriği veya taraflar değiştirilemez; yalnızca okundu bilgisi güncellenebilir.';
  end if;
  return new;
end;
$$;
