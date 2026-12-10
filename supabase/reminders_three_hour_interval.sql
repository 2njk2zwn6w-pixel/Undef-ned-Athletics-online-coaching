-- Three-hour water and meal reminders (Istanbul time); other reminder schedules unchanged.
CREATE OR REPLACE FUNCTION internal.deliver_athletics_reminders()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  tz_now timestamp:=now() at time zone 'Europe/Istanbul';
  day_here date;
  week_start date;
  minute_here text;
  hour_here integer;
  weekday_here integer;
  dispatched integer;
begin
  day_here:=tz_now::date;
  week_start:=date_trunc('week',tz_now)::date;
  minute_here:=to_char(tz_now,'HH24:MI');
  hour_here:=extract(hour from tz_now)::integer;
  weekday_here:=extract(isodow from tz_now)::integer;

  with due as (
    -- Hydration and meal reminders every 3 hours, 09:00 through 21:00 Turkey time.
    select p.id as user_id, ('water_'||to_char(tz_now,'HH24'))::text as kind
      from public.profiles p
      left join public.reminder_preferences rp on rp.user_id=p.id
      where p.status='active' and p.role='athlete'
        and minute_here=to_char(tz_now,'HH24')||':00'
        and hour_here in (9,12,15,18,21)
        and coalesce(rp.meals_enabled,true)
    union all
    select p.id, 'meal_'||to_char(tz_now,'HH24')
      from public.profiles p
      left join public.reminder_preferences rp on rp.user_id=p.id
      where p.status='active' and p.role='athlete'
        and minute_here=to_char(tz_now,'HH24')||':00'
        and hour_here in (9,12,15,18,21)
        and coalesce(rp.meals_enabled,true)
        and exists(select 1 from public.nutrition_plans np where np.athlete_id=p.id and np.is_active)
    union all
    -- Every 3 hours, starting at 09:00; 21:00 is last before the 23:00 cutoff.
    select p.id, 'training_'||to_char(tz_now,'HH24')
      from public.profiles p
      left join public.reminder_preferences rp on rp.user_id=p.id
      where p.status='active' and p.role='athlete'
        and minute_here=to_char(tz_now,'HH24')||':00'
        and hour_here in (9,12,15,18,21)
        and coalesce(rp.training_enabled,true)
        and exists(select 1 from public.training_plans tp where tp.athlete_id=p.id and tp.is_active)
        and not exists(select 1 from public.workout_sessions ws
          where ws.athlete_id=p.id and ws.log_date=day_here)
    union all
    -- New-day mission reminder at midnight.
    select p.id,'daily_midnight'
      from public.profiles p
      where p.status='active' and p.role='athlete' and minute_here='00:00'
    union all
    -- Keep the configured weekly check-in reminder intact.
    select rp.user_id,'checkin'
      from public.reminder_preferences rp
      join public.profiles p on p.id=rp.user_id and p.status='active' and p.role='athlete'
      where rp.checkin_enabled and rp.checkin_weekday=weekday_here
        and to_char(rp.checkin_time,'HH24:MI')=minute_here
        and exists(select 1 from public.athlete_coaches ac where ac.athlete_id=rp.user_id)
        and not exists(select 1 from public.check_ins c
          where c.athlete_id=rp.user_id and c.check_in_date between week_start and day_here)
        and not exists(select 1 from public.ua_v2_logs l
          where l.athlete_id=rp.user_id and l.kind='checkin'
            and l.log_date between week_start and day_here)
  ), sent as (
    insert into internal.athletics_reminder_deliveries(user_id,reminder_kind,scheduled_date)
    select distinct user_id,kind,day_here from due
    on conflict do nothing
    returning user_id,reminder_kind
  ), alerts as (
    insert into public.notifications(user_id,actor_id,type,title,body,link_tab)
    select user_id,null,'reminder_'||reminder_kind,
      case
        when reminder_kind like 'water_%' then 'Su içme hatırlatıcısı'
        when reminder_kind like 'meal_%' then 'Öğün takibi hatırlatıcısı'
        when reminder_kind like 'training_%' then 'Antrenman hatırlatıcısı'
        when reminder_kind='daily_midnight' then 'Yeni gün · Günlük görevlerin'
        else 'Haftalık check-in zamanı'
      end,
      case
        when reminder_kind like 'water_%' then 'Günlük su hedefini kontrol et ve içtiğin suyu kaydet.'
        when reminder_kind like 'meal_%' then 'Beslenme programını kontrol et; tamamladığın öğünleri işaretle.'
        when reminder_kind like 'training_%' then 'Bugün antrenman planın varsa başlamayı ve setlerini kaydetmeyi unutma.'
        when reminder_kind='daily_midnight' then 'Yeni gün başladı. Su, adım, uyku, enerji ve günlük görevlerini takip etmeyi unutma.'
        else 'Ölçümlerini ve haftalık durumunu koçunla paylaş.'
      end,
      case when reminder_kind like 'water_%' or reminder_kind='daily_midnight' then 'overview'
        when reminder_kind like 'meal_%' then 'nutrition'
        when reminder_kind like 'training_%' then 'training'
        else 'progress' end
    from sent returning id
  ) select count(*) into dispatched from alerts;
  return dispatched;
end $function$

