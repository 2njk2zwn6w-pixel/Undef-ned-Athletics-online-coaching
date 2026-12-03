-- Undefined Athletics: smart notification migration snapshot, 2026-12-03

alter table public.reminder_preferences add column if not exists plan_alerts boolean not null default true;

alter table public.reminder_preferences add column if not exists feedback_alerts boolean not null default true;

alter table public.reminder_preferences add column if not exists arena_alerts boolean not null default true;

CREATE OR REPLACE FUNCTION internal.ua_reminder_meal_slot(p_label text, p_position bigint)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case
    when coalesce(p_label,'') ~* '(kahvalt|breakfast|sabah)' then 'breakfast'
    when coalesce(p_label,'') ~* '(öğle|ogle|lunch|öğlen)' then 'lunch'
    when coalesce(p_label,'') ~* '(akşam|aksam|dinner)' then 'dinner'
    when btrim(coalesce(p_label,'')) ~* '^(öğün|ogun|meal)([[:space:]]+[0-9]+)?$' then
      case p_position when 1 then 'breakfast' when 2 then 'lunch' when 3 then 'dinner' else null end
    else null
  end;
$function$
;

CREATE OR REPLACE FUNCTION internal.ua_reminder_meal_done(p_athlete uuid, p_kind text, p_date date)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1
    from public.nutrition_plans np
    cross join lateral jsonb_array_elements(
      case
        when jsonb_typeof(np.plan_data) = 'array' then np.plan_data
        when jsonb_typeof(np.plan_data->'meals') = 'array' then np.plan_data->'meals'
        else '[]'::jsonb
      end
    ) with ordinality as m(meal,pos)
    join public.ua_v2_logs log on log.athlete_id = p_athlete
      and log.kind = 'meal'
      and log.log_date = p_date
      and (log.entry_key = np.id::text || ':' || coalesce(nullif(m.meal->>'id',''), 'legacy-meal-'||(m.pos-1)::text)
        or log.entry_key = nullif(m.meal->>'legacy_entry',''))
      and log.payload->>'done' = 'true'
    where np.athlete_id = p_athlete and np.is_active
      and internal.ua_reminder_meal_slot(
        coalesce(nullif(btrim(m.meal->>'meal'),''), nullif(btrim(m.meal->>'name'),''), 'Öğün '||m.pos::text),
        m.pos
      ) = p_kind
  );
$function$
;

CREATE OR REPLACE FUNCTION internal.ua_notify_new_coach_plan()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  kind text;
  destination text;
  label text;
begin
  -- New active plan, or a plan which just became active.
  if new.is_active is distinct from true then return new; end if;
  if tg_op = 'UPDATE' and old.is_active is not distinct from true then return new; end if;

  if tg_table_name = 'training_plans' then
    kind := 'training_plan'; destination := 'training'; label := 'Yeni antrenman programı';
  else
    kind := 'nutrition_plan'; destination := 'nutrition'; label := 'Yeni beslenme programı';
  end if;

  if exists (
    select 1 from public.athlete_coaches ac
    join public.profiles p on p.id=ac.athlete_id and p.role='athlete' and p.status='active'
    where ac.athlete_id=new.athlete_id and ac.coach_id=new.coach_id
  ) and coalesce(
    (select rp.plan_alerts from public.reminder_preferences rp where rp.user_id=new.athlete_id),
    true
  ) then
    insert into public.notifications (user_id,actor_id,type,title,body,link_tab)
    values (new.athlete_id,new.coach_id,kind,label,
      'Koçun '||left(coalesce(nullif(btrim(new.title),''),'yeni program'),100)||' programını atadı. Görmek için dokun.',
      destination);
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION internal.ua_notify_coach_checkin_review()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.status = 'reviewed' and old.status is distinct from 'reviewed'
     and exists(
       select 1 from public.athlete_coaches ac
       join public.profiles p on p.id=ac.athlete_id and p.status='active' and p.role='athlete'
       where ac.athlete_id=new.athlete_id and ac.coach_id=new.coach_id
     )
     and coalesce(
       (select rp.feedback_alerts from public.reminder_preferences rp where rp.user_id=new.athlete_id),
       true
     )
  then
    insert into public.notifications (user_id,actor_id,type,title,body,link_tab)
    values (new.athlete_id,new.coach_id,'checkin_feedback','Formun değerlendirildi',
      'Koçun haftalık check-in formunu değerlendirdi. Geri bildirimi görmek için dokun.','progress');
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION raid_private.ua_notify_boss_defeated()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare boss_name text;
begin
  if old.state is distinct from 'active' or new.state is distinct from 'defeated' then return new; end if;
  select b.name into boss_name from raid_private.bosses b where b.id=new.boss_id;
  insert into public.notifications(user_id,actor_id,type,title,body,link_tab)
  select p.id,null,'arena_boss_defeated','ARENA ZAFERİ! Boss yenildi',
    left(coalesce(boss_name,'Arena bossu'),90)||' mağlup edildi! Ödül, koç onayından sonra kesinleşir.','game'
  from public.profiles p
  left join public.reminder_preferences rp on rp.user_id=p.id
  where p.status='active' and p.role in ('athlete','coach')
    and coalesce(rp.arena_alerts,true);
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION internal.deliver_athletics_reminders()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  tz_now timestamp := now() at time zone 'Europe/Istanbul';
  day_here date;
  week_start date;
  minute_here text;
  weekday_here integer;
  dispatched integer;
begin
  day_here := tz_now::date;
  week_start := date_trunc('week',tz_now)::date;
  minute_here := to_char(tz_now,'HH24:MI');
  weekday_here := extract(isodow from tz_now)::integer;

  with due as (
    select r.user_id,'training'::text as kind
    from public.reminder_preferences r
    join public.profiles p on p.id=r.user_id and p.status='active' and p.role='athlete'
    where r.training_enabled and to_char(r.training_time,'HH24:MI')=minute_here
      and exists(select 1 from public.training_plans t where t.athlete_id=r.user_id and t.is_active)
      and not exists(select 1 from public.workout_sessions s where s.athlete_id=r.user_id and s.log_date=day_here and s.completed_at is not null)
    union all
    select r.user_id,'breakfast' from public.reminder_preferences r
    join public.profiles p on p.id=r.user_id and p.status='active' and p.role='athlete'
    where r.meals_enabled and to_char(r.breakfast_time,'HH24:MI')=minute_here
      and exists(select 1 from public.nutrition_plans np where np.athlete_id=r.user_id and np.is_active)
      and not internal.ua_reminder_meal_done(r.user_id,'breakfast',day_here)
    union all
    select r.user_id,'lunch' from public.reminder_preferences r
    join public.profiles p on p.id=r.user_id and p.status='active' and p.role='athlete'
    where r.meals_enabled and to_char(r.lunch_time,'HH24:MI')=minute_here
      and exists(select 1 from public.nutrition_plans np where np.athlete_id=r.user_id and np.is_active)
      and not internal.ua_reminder_meal_done(r.user_id,'lunch',day_here)
    union all
    select r.user_id,'dinner' from public.reminder_preferences r
    join public.profiles p on p.id=r.user_id and p.status='active' and p.role='athlete'
    where r.meals_enabled and to_char(r.dinner_time,'HH24:MI')=minute_here
      and exists(select 1 from public.nutrition_plans np where np.athlete_id=r.user_id and np.is_active)
      and not internal.ua_reminder_meal_done(r.user_id,'dinner',day_here)
    union all
    select r.user_id,'checkin' from public.reminder_preferences r
    join public.profiles p on p.id=r.user_id and p.status='active' and p.role='athlete'
    where r.checkin_enabled and r.checkin_weekday=weekday_here
      and to_char(r.checkin_time,'HH24:MI')=minute_here
      and exists(select 1 from public.athlete_coaches ac where ac.athlete_id=r.user_id)
      and not exists(select 1 from public.check_ins c where c.athlete_id=r.user_id and c.check_in_date>=week_start and c.check_in_date<=day_here)
      and not exists(select 1 from public.ua_v2_logs l where l.athlete_id=r.user_id and l.kind='checkin' and l.log_date>=week_start and l.log_date<=day_here)
  ), sent as (
    insert into internal.athletics_reminder_deliveries(user_id,reminder_kind,scheduled_date)
    select user_id,kind,day_here from due
    on conflict do nothing
    returning user_id,reminder_kind
  ), alerts as (
    insert into public.notifications(user_id,actor_id,type,title,body,link_tab)
    select user_id,null,'reminder_'||reminder_kind,
      case reminder_kind
        when 'training' then 'Antrenman zamanı'
        when 'breakfast' then 'Kahvaltı hatırlatıcısı'
        when 'lunch' then 'Öğle öğünü hatırlatıcısı'
        when 'dinner' then 'Akşam öğünü hatırlatıcısı'
        else 'Haftalık check-in zamanı' end,
      case reminder_kind
        when 'training' then 'Bugünkü antrenmanını ve setlerini kaydetmeyi unutma.'
        when 'checkin' then 'Ölçümlerini ve haftalık durumunu koçunla paylaş.'
        else 'Öğününü tamamladığında Yedim olarak işaretle.' end,
      case reminder_kind
        when 'training' then 'training'
        when 'checkin' then 'progress'
        else 'nutrition' end
    from sent returning id
  ) select count(*) into dispatched from alerts;
  return dispatched;
end;
$function$
;

revoke all on function internal.ua_reminder_meal_slot(text,bigint) from public,anon,authenticated;
revoke all on function internal.ua_reminder_meal_done(uuid,text,date) from public,anon,authenticated;
revoke all on function internal.ua_notify_new_coach_plan() from public,anon,authenticated;
revoke all on function internal.ua_notify_coach_checkin_review() from public,anon,authenticated;
revoke all on function raid_private.ua_notify_boss_defeated() from public,anon,authenticated;
revoke all on function internal.deliver_athletics_reminders() from public,anon,authenticated;
drop trigger if exists ua_training_plan_published on public.training_plans;
create trigger ua_training_plan_published after insert or update of is_active on public.training_plans for each row execute function internal.ua_notify_new_coach_plan();
drop trigger if exists ua_nutrition_plan_published on public.nutrition_plans;
create trigger ua_nutrition_plan_published after insert or update of is_active on public.nutrition_plans for each row execute function internal.ua_notify_new_coach_plan();
drop trigger if exists ua_checkin_reviewed_notification on public.check_ins;
create trigger ua_checkin_reviewed_notification after update of status on public.check_ins for each row execute function internal.ua_notify_coach_checkin_review();
drop trigger if exists ua_boss_defeated_notification on raid_private.rounds;
create trigger ua_boss_defeated_notification after update of state on raid_private.rounds for each row execute function raid_private.ua_notify_boss_defeated();