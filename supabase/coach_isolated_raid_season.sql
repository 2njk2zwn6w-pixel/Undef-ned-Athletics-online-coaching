
-- Isolated coach raid season. Legacy raid_private.rounds/hits are retained as archive.
-- The first round starts Monday 2026-12-07 08:00 Europe/Istanbul (05:00 UTC).
CREATE OR REPLACE FUNCTION raid_private.score_hit_v2()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE
  sess public.workout_sessions%rowtype;
  cid uuid;
  idx bigint;
  rnd raid_private.coach_rounds%rowtype;
  body_kg numeric;
  coeff numeric := 1;
  raw integer := 0;
  now_at timestamptz := clock_timestamp();
  valid_slot boolean := false;
  total_damage bigint;
  leader uuid;
BEGIN
  SELECT * INTO sess FROM public.workout_sessions WHERE id = NEW.session_id;
  IF NOT FOUND OR sess.athlete_id <> NEW.athlete_id OR sess.completed_at IS NOT NULL THEN RETURN NEW; END IF;
  SELECT EXISTS (
    SELECT 1 FROM jsonb_array_elements(
      CASE WHEN jsonb_typeof(sess.day_snapshot->'exercises')='array'
      THEN sess.day_snapshot->'exercises' ELSE '[]'::jsonb END
    ) e
    WHERE e->>'id'=NEW.exercise_id AND e->>'name'=NEW.exercise_name
      AND NEW.set_index >= 0
      AND NEW.set_index < least(30, CASE WHEN (e->>'sets') ~ '^[0-9]{1,2}$' THEN (e->>'sets')::int ELSE 0 END)
  ) INTO valid_slot;
  IF valid_slot AND NEW.completed IS TRUE AND NEW.weight_kg >= 0 AND NEW.weight_kg <= 350 AND NEW.reps BETWEEN 1 AND 30 THEN
    SELECT coalesce(
      (SELECT m.body_weight_kg FROM public.body_measurements m WHERE m.athlete_id=NEW.athlete_id
       AND m.body_weight_kg BETWEEN 40 AND 250 AND m.measured_on <= (now_at AT TIME ZONE 'Europe/Istanbul')::date
       ORDER BY m.measured_on DESC,m.created_at DESC LIMIT 1),
      (SELECT p.weight_kg FROM public.profiles p WHERE p.id=NEW.athlete_id AND p.weight_kg BETWEEN 40 AND 250)
    ) INTO body_kg;
    body_kg := coalesce(body_kg, 0);
    IF NEW.exercise_name ~* '(curl|biceps|triceps|pushdown|extension|raise|calf)' THEN coeff:=0.7; END IF;
    IF NEW.exercise_name ~* '(squat|deadlift|romanian)' THEN coeff:=1.2; END IF;
    IF NEW.exercise_name ~* '(plank|pull.?up|barfiks|push.?up|şınav)' AND NEW.weight_kg=0 THEN
      raw:=least(2000,round(50*NEW.reps*coeff)::int);
    ELSE
      raw:=least(2000,round((NEW.weight_kg*NEW.reps/(CASE WHEN body_kg=0 THEN 100 ELSE body_kg END))*100*coeff)::int);
    END IF;
  END IF;
  -- Each coach has their own hit, damage cap, leaderboard and winner.
  FOR cid IN (
    SELECT ac.coach_id FROM public.athlete_coaches ac
      JOIN public.profiles c ON c.id=ac.coach_id AND c.role='coach' AND c.status='active'
      WHERE ac.athlete_id=NEW.athlete_id
    UNION
    SELECT p.id FROM public.profiles p
      WHERE p.id=NEW.athlete_id AND p.role='coach' AND p.status='active'
  ) LOOP
    idx := raid_private.ensure_coach_round(cid,now_at);
    SELECT * INTO rnd FROM raid_private.coach_rounds
    WHERE coach_id=cid AND round_no=idx FOR UPDATE;
    IF NOT FOUND OR rnd.state <> 'active' OR now_at < rnd.starts_at OR now_at >= rnd.ends_at THEN CONTINUE; END IF;
    IF NOT valid_slot OR NEW.completed IS NOT TRUE OR NEW.weight_kg < 0 OR NEW.weight_kg > 350 OR NEW.reps < 1 OR NEW.reps > 30 THEN
      UPDATE raid_private.coach_hits SET damage=0 WHERE set_id=NEW.id AND coach_id=cid AND round_no=idx;
    ELSE
      INSERT INTO raid_private.coach_hits(set_id,coach_id,round_no,athlete_id,hit_at,weight_snapshot,damage)
      VALUES(NEW.id,cid,idx,NEW.athlete_id,now_at,body_kg,raw)
      ON CONFLICT (set_id,coach_id) DO UPDATE
      SET damage=EXCLUDED.damage, weight_snapshot=EXCLUDED.weight_snapshot
      WHERE raid_private.coach_hits.round_no=EXCLUDED.round_no;
    END IF;
    SELECT coalesce(sum(damage),0) INTO total_damage FROM raid_private.coach_scores(cid,idx);
    IF total_damage >= (SELECT hp FROM raid_private.bosses WHERE id=rnd.boss_id) THEN
      SELECT athlete_id INTO leader FROM raid_private.coach_scores(cid,idx)
      ORDER BY damage DESC,athlete_id LIMIT 1;
      UPDATE raid_private.coach_rounds SET state='defeated',defeated_at=now_at,
        winner_id=leader,award_state='pending_review'
      WHERE coach_id=cid AND round_no=idx AND state='active';
    END IF;
  END LOOP;
  RETURN NEW;
END $fn$;
DROP TRIGGER IF EXISTS raid_record_hit ON public.workout_sets;
CREATE TRIGGER raid_record_hit AFTER INSERT OR UPDATE ON public.workout_sets
FOR EACH ROW EXECUTE FUNCTION raid_private.score_hit_v2();

CREATE OR REPLACE FUNCTION raid_private.coach_review_queue()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $fn$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'round_no',r.round_no,'boss',b.name,
    'winner_alias','Sporcu '||upper(right(r.winner_id::text,4)),
    'prize',r.prize,'ends_at',r.ends_at) ORDER BY r.round_no DESC),'[]'::jsonb)
  FROM raid_private.coach_rounds r JOIN raid_private.bosses b ON b.id=r.boss_id
  JOIN public.profiles p ON p.id=r.coach_id
  WHERE r.coach_id=(SELECT auth.uid()) AND p.role='coach' AND p.status='active'
    AND r.state='defeated' AND r.award_state='pending_review';
$fn$;

CREATE OR REPLACE FUNCTION raid_private.coach_review_award(p_round bigint,p_decision text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE cid uuid:=(SELECT auth.uid()); existing record;
BEGIN
 IF cid IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=cid AND role='coach' AND status='active') THEN
   RAISE EXCEPTION 'Koç yetkisi gerekli';
 END IF;
 IF p_decision NOT IN ('approved','rejected') THEN RAISE EXCEPTION 'Geçersiz karar'; END IF;
 SELECT state,award_state,winner_id INTO existing FROM raid_private.coach_rounds
 WHERE coach_id=cid AND round_no=p_round FOR UPDATE;
 IF NOT FOUND OR existing.winner_id IS NULL OR existing.state<>'defeated' OR existing.award_state<>'pending_review'
 THEN RAISE EXCEPTION 'İncelenecek bekleyen ödül bulunamadı'; END IF;
 UPDATE raid_private.coach_rounds SET award_state=p_decision,reviewed_by=cid,reviewed_at=clock_timestamp()
 WHERE coach_id=cid AND round_no=p_round;
 RETURN jsonb_build_object('round_no',p_round,'award_state',p_decision);
END $fn$;

CREATE OR REPLACE FUNCTION public.raid_overview()
RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path TO ''
AS $fn$ SELECT raid_private.coach_overview() $fn$;
CREATE OR REPLACE FUNCTION public.raid_review_queue()
RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path TO ''
AS $fn$ SELECT raid_private.coach_review_queue() $fn$;
CREATE OR REPLACE FUNCTION public.raid_review_award(p_round bigint,p_decision text)
RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path TO ''
AS $fn$ SELECT raid_private.coach_review_award(p_round,p_decision) $fn$;
CREATE OR REPLACE FUNCTION public.raid_review_award(p_round bigint,p_approve boolean)
RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path TO ''
AS $fn$ SELECT raid_private.coach_review_award(p_round,CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END) $fn$;

CREATE OR REPLACE FUNCTION public.raid_coach_rewards()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE cid uuid:=(SELECT auth.uid()); result jsonb;
BEGIN
 IF cid IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=cid AND role='coach' AND status='active')
 THEN RAISE EXCEPTION 'Koç yetkisi gerekli'; END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('boss_id',b.id,'boss',b.name,
  'prize',coalesce(cr.prize,'')) ORDER BY b.id),'[]'::jsonb) INTO result
 FROM raid_private.bosses b LEFT JOIN raid_private.coach_rewards cr ON cr.coach_id=cid AND cr.boss_id=b.id;
 RETURN result;
END $fn$;

CREATE OR REPLACE FUNCTION public.raid_set_reward(p_boss_id integer,p_prize text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE cid uuid:=(SELECT auth.uid()); gift text:=btrim(coalesce(p_prize,''));
BEGIN
 IF cid IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=cid AND role='coach' AND status='active')
 THEN RAISE EXCEPTION 'Koç yetkisi gerekli'; END IF;
 IF NOT EXISTS(SELECT 1 FROM raid_private.bosses WHERE id=p_boss_id) THEN RAISE EXCEPTION 'Bilinmeyen boss'; END IF;
 IF char_length(gift)<2 OR char_length(gift)>140 THEN RAISE EXCEPTION 'Ödül açıklaması 2–140 karakter olmalı'; END IF;
 INSERT INTO raid_private.coach_rewards(coach_id,boss_id,prize)
 VALUES(cid,p_boss_id,gift)
 ON CONFLICT(coach_id,boss_id) DO UPDATE SET prize=EXCLUDED.prize,updated_at=clock_timestamp();
 -- Freeze rewards as soon as a raid starts; allow editing scheduled rounds only.
 UPDATE raid_private.coach_rounds SET prize=gift
 WHERE coach_id=cid AND boss_id=p_boss_id AND state='scheduled' AND starts_at>clock_timestamp();
 RETURN jsonb_build_object('boss_id',p_boss_id,'prize',gift);
END $fn$;
REVOKE ALL ON FUNCTION public.raid_coach_rewards() FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.raid_set_reward(integer,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.raid_coach_rewards() TO authenticated;
GRANT EXECUTE ON FUNCTION public.raid_set_reward(integer,text) TO authenticated;

CREATE OR REPLACE FUNCTION raid_private.coach_notify_boss_defeated()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE boss_name text;
BEGIN
 IF OLD.state IS DISTINCT FROM 'active' OR NEW.state IS DISTINCT FROM 'defeated' THEN RETURN NEW; END IF;
 SELECT name INTO boss_name FROM raid_private.bosses WHERE id=NEW.boss_id;
 INSERT INTO public.notifications(user_id,actor_id,type,title,body,link_tab)
 SELECT p.id,NULL,'arena_boss_defeated','ARENA ZAFERİ! Boss yenildi',
   left(coalesce(boss_name,'Arena bossu'),90)||' mağlup edildi! Ödül, koç onayından sonra kesinleşir.','game'
 FROM public.profiles p
 LEFT JOIN public.reminder_preferences rp ON rp.user_id=p.id
 WHERE p.status='active'
   AND (p.id=NEW.coach_id OR EXISTS(
      SELECT 1 FROM public.athlete_coaches ac WHERE ac.athlete_id=p.id AND ac.coach_id=NEW.coach_id))
   AND coalesce(rp.arena_alerts,true);
 RETURN NEW;
END $fn$;
DROP TRIGGER IF EXISTS coach_raid_boss_defeated ON raid_private.coach_rounds;
CREATE TRIGGER coach_raid_boss_defeated AFTER UPDATE OF state ON raid_private.coach_rounds
FOR EACH ROW EXECUTE FUNCTION raid_private.coach_notify_boss_defeated();
