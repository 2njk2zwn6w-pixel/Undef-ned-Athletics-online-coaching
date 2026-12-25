-- Read-only account deletion preflight. No account/data is removed or modified.
-- Execute with an authorized database operator in STAGING only.
-- psql -v target_user_id='<verified UUID>' -f scripts/mobile-account-deletion-preflight.sql
\set ON_ERROR_STOP on
BEGIN READ ONLY;
SET LOCAL statement_timeout='15s';
WITH target AS (SELECT :'target_user_id'::uuid AS id),
direct_counts AS (
 SELECT 'arena_characters' AS category, count(*)::bigint AS matched FROM public.arena_characters, target WHERE (arena_characters.athlete_id=target.id)
 UNION ALL
 SELECT 'athlete_coaches' AS category, count(*)::bigint AS matched FROM public.athlete_coaches, target WHERE (athlete_coaches.coach_id=target.id OR athlete_coaches.athlete_id=target.id)
 UNION ALL
 SELECT 'body_measurements' AS category, count(*)::bigint AS matched FROM public.body_measurements, target WHERE (body_measurements.athlete_id=target.id OR body_measurements.recorded_by=target.id)
 UNION ALL
 SELECT 'check_ins' AS category, count(*)::bigint AS matched FROM public.check_ins, target WHERE (check_ins.athlete_id=target.id OR check_ins.coach_id=target.id)
 UNION ALL
 SELECT 'coach_invites' AS category, count(*)::bigint AS matched FROM public.coach_invites, target WHERE (coach_invites.coach_id=target.id OR coach_invites.redeemed_by=target.id)
 UNION ALL
 SELECT 'coach_notes' AS category, count(*)::bigint AS matched FROM public.coach_notes, target WHERE (coach_notes.coach_id=target.id OR coach_notes.athlete_id=target.id)
 UNION ALL
 SELECT 'daily_logs' AS category, count(*)::bigint AS matched FROM public.daily_logs, target WHERE (daily_logs.athlete_id=target.id)
 UNION ALL
 SELECT 'food_library' AS category, count(*)::bigint AS matched FROM public.food_library, target WHERE (food_library.coach_id=target.id)
 UNION ALL
 SELECT 'messages' AS category, count(*)::bigint AS matched FROM public.messages, target WHERE (messages.sender_id=target.id OR messages.receiver_id=target.id)
 UNION ALL
 SELECT 'notifications' AS category, count(*)::bigint AS matched FROM public.notifications, target WHERE (notifications.user_id=target.id OR notifications.actor_id=target.id)
 UNION ALL
 SELECT 'nutrition_plans' AS category, count(*)::bigint AS matched FROM public.nutrition_plans, target WHERE (nutrition_plans.athlete_id=target.id OR nutrition_plans.coach_id=target.id)
 UNION ALL
 SELECT 'profiles' AS category, count(*)::bigint AS matched FROM public.profiles, target WHERE (profiles.id=target.id)
 UNION ALL
 SELECT 'progress_photos' AS category, count(*)::bigint AS matched FROM public.progress_photos, target WHERE (progress_photos.athlete_id=target.id OR progress_photos.coach_id=target.id)
 UNION ALL
 SELECT 'reminder_preferences' AS category, count(*)::bigint AS matched FROM public.reminder_preferences, target WHERE (reminder_preferences.user_id=target.id)
 UNION ALL
 SELECT 'training_plans' AS category, count(*)::bigint AS matched FROM public.training_plans, target WHERE (training_plans.athlete_id=target.id OR training_plans.coach_id=target.id)
 UNION ALL
 SELECT 'ua_account_deletion_requests' AS category, count(*)::bigint AS matched FROM public.ua_account_deletion_requests, target WHERE (ua_account_deletion_requests.user_id=target.id)
 UNION ALL
 SELECT 'ua_announcements' AS category, count(*)::bigint AS matched FROM public.ua_announcements, target WHERE (ua_announcements.author_id=target.id)
 UNION ALL
 SELECT 'ua_coach_payment_requests' AS category, count(*)::bigint AS matched FROM public.ua_coach_payment_requests, target WHERE (ua_coach_payment_requests.coach_id=target.id OR ua_coach_payment_requests.reviewed_by=target.id)
 UNION ALL
 SELECT 'ua_coach_subscriptions' AS category, count(*)::bigint AS matched FROM public.ua_coach_subscriptions, target WHERE (ua_coach_subscriptions.coach_id=target.id)
 UNION ALL
 SELECT 'ua_pt_appointments' AS category, count(*)::bigint AS matched FROM public.ua_pt_appointments, target WHERE (ua_pt_appointments.coach_id=target.id OR ua_pt_appointments.athlete_id=target.id OR ua_pt_appointments.created_by=target.id)
 UNION ALL
 SELECT 'ua_student_coaching_enrollments' AS category, count(*)::bigint AS matched FROM public.ua_student_coaching_enrollments, target WHERE (ua_student_coaching_enrollments.athlete_id=target.id OR ua_student_coaching_enrollments.coach_id=target.id)
 UNION ALL
 SELECT 'ua_student_coaching_requests' AS category, count(*)::bigint AS matched FROM public.ua_student_coaching_requests, target WHERE (ua_student_coaching_requests.athlete_id=target.id OR ua_student_coaching_requests.coach_id=target.id OR ua_student_coaching_requests.reviewed_by=target.id)
 UNION ALL
 SELECT 'ua_student_manual_coaching_access' AS category, count(*)::bigint AS matched FROM public.ua_student_manual_coaching_access, target WHERE (ua_student_manual_coaching_access.coach_id=target.id OR ua_student_manual_coaching_access.athlete_id=target.id)
 UNION ALL
 SELECT 'ua_training_templates' AS category, count(*)::bigint AS matched FROM public.ua_training_templates, target WHERE (ua_training_templates.coach_id=target.id)
 UNION ALL
 SELECT 'ua_v2_logs' AS category, count(*)::bigint AS matched FROM public.ua_v2_logs, target WHERE (ua_v2_logs.athlete_id=target.id)
 UNION ALL
 SELECT 'workout_sessions' AS category, count(*)::bigint AS matched FROM public.workout_sessions, target WHERE (workout_sessions.athlete_id=target.id)
 UNION ALL
 SELECT 'workout_sets' AS category, count(*)::bigint AS matched FROM public.workout_sets, target WHERE (workout_sets.athlete_id=target.id)
 UNION ALL
 SELECT 'internal.ua_platform_admins' AS category, count(*)::bigint AS matched FROM internal.ua_platform_admins x, target WHERE (x.user_id=target.id)
 UNION ALL
 SELECT 'internal.ua_trial_role_permits' AS category, count(*)::bigint AS matched FROM internal.ua_trial_role_permits x, target WHERE (x.user_id=target.id)
 UNION ALL
 SELECT 'raid_private.coach_hits' AS category, count(*)::bigint AS matched FROM raid_private.coach_hits x, target WHERE (x.coach_id=target.id OR x.athlete_id=target.id)
 UNION ALL
 SELECT 'raid_private.coach_rewards' AS category, count(*)::bigint AS matched FROM raid_private.coach_rewards x, target WHERE (x.coach_id=target.id)
 UNION ALL
 SELECT 'raid_private.coach_rounds' AS category, count(*)::bigint AS matched FROM raid_private.coach_rounds x, target WHERE (x.coach_id=target.id OR x.winner_id=target.id OR x.reviewed_by=target.id)
),
risk_counts AS (
 SELECT 'pending_request' AS category, count(*)::bigint AS matched FROM public.ua_account_deletion_requests x, target WHERE (x.user_id=target.id AND x.status IN ('pending','processing'))
 UNION ALL
 SELECT 'other_athletes_training_plans' AS category, count(*)::bigint AS matched FROM public.training_plans x, target WHERE (x.coach_id=target.id AND x.athlete_id<>target.id)
 UNION ALL
 SELECT 'other_athletes_nutrition_plans' AS category, count(*)::bigint AS matched FROM public.nutrition_plans x, target WHERE (x.coach_id=target.id AND x.athlete_id<>target.id)
 UNION ALL
 SELECT 'other_athletes_workout_sessions_via_coach_plan' AS category, count(*)::bigint AS matched FROM public.workout_sessions s JOIN public.training_plans p ON p.id=s.plan_id, target WHERE (p.coach_id=target.id AND s.athlete_id<>target.id)
 UNION ALL
 SELECT 'own_workout_sessions_plan_restrict' AS category, count(*)::bigint AS matched FROM public.workout_sessions s, target WHERE (s.athlete_id=target.id)
 UNION ALL
 SELECT 'other_athletes_check_ins' AS category, count(*)::bigint AS matched FROM public.check_ins x, target WHERE (x.coach_id=target.id AND x.athlete_id<>target.id)
 UNION ALL
 SELECT 'other_athletes_coach_notes' AS category, count(*)::bigint AS matched FROM public.coach_notes x, target WHERE (x.coach_id=target.id AND x.athlete_id<>target.id)
 UNION ALL
 SELECT 'other_athletes_progress_photos_coach_link' AS category, count(*)::bigint AS matched FROM public.progress_photos x, target WHERE (x.coach_id=target.id AND x.athlete_id<>target.id)
 UNION ALL
 SELECT 'other_athletes_coaching_enrollments' AS category, count(*)::bigint AS matched FROM public.ua_student_coaching_enrollments x, target WHERE (x.coach_id=target.id AND x.athlete_id<>target.id)
 UNION ALL
 SELECT 'other_athletes_coaching_requests' AS category, count(*)::bigint AS matched FROM public.ua_student_coaching_requests x, target WHERE (x.coach_id=target.id AND x.athlete_id<>target.id)
 UNION ALL
 SELECT 'other_athletes_appointments' AS category, count(*)::bigint AS matched FROM public.ua_pt_appointments x, target WHERE (x.coach_id=target.id AND x.athlete_id<>target.id)
 UNION ALL
 SELECT 'other_athletes_links' AS category, count(*)::bigint AS matched FROM public.athlete_coaches x, target WHERE (x.coach_id=target.id AND x.athlete_id<>target.id)
 UNION ALL
 SELECT 'restrict_announcement_author' AS category, count(*)::bigint AS matched FROM public.ua_announcements x, target WHERE (x.author_id=target.id)
 UNION ALL
 SELECT 'restrict_payment_reviewer' AS category, count(*)::bigint AS matched FROM public.ua_coach_payment_requests x, target WHERE (x.reviewed_by=target.id AND x.coach_id<>target.id)
 UNION ALL
 SELECT 'restrict_coaching_reviewer' AS category, count(*)::bigint AS matched FROM public.ua_student_coaching_requests x, target WHERE (x.reviewed_by=target.id AND x.athlete_id<>target.id AND x.coach_id<>target.id)
 UNION ALL
 SELECT 'restrict_appointment_creator' AS category, count(*)::bigint AS matched FROM public.ua_pt_appointments x, target WHERE (x.created_by=target.id AND x.coach_id<>target.id AND x.athlete_id<>target.id)
 UNION ALL
 SELECT 'storage_owned_objects_all_buckets' AS category, count(*)::bigint AS matched FROM storage.objects x, target WHERE (x.owner_id=target.id::text OR x.owner=target.id)
 UNION ALL
 SELECT 'storage_matching_photo_paths' AS category, count(*)::bigint AS matched FROM storage.objects x, public.progress_photos p, target WHERE (x.bucket_id='progress-photos' AND x.name=p.storage_path AND p.athlete_id=target.id)
 UNION ALL
 SELECT 'storage_owned_exercise_videos_shared' AS category, count(*)::bigint AS matched FROM storage.objects x, target WHERE (x.bucket_id='exercise-videos' AND (x.owner_id=target.id::text OR x.owner=target.id))
 UNION ALL
 SELECT 'auth_sessions' AS category, count(*)::bigint AS matched FROM auth.sessions x, target WHERE (x.user_id=target.id)
 UNION ALL
 SELECT 'arena_other_athlete_hits' AS category, count(*)::bigint AS matched FROM raid_private.coach_hits x, target WHERE (x.coach_id=target.id AND x.athlete_id<>target.id)
 UNION ALL
 SELECT 'arena_coach_rounds_winner_other_coach' AS category, count(*)::bigint AS matched FROM raid_private.coach_rounds x, target WHERE (x.winner_id=target.id AND x.coach_id<>target.id)
 UNION ALL
 SELECT 'arena_coach_rounds_reviewer_other_coach' AS category, count(*)::bigint AS matched FROM raid_private.coach_rounds x, target WHERE (x.reviewed_by=target.id AND x.coach_id<>target.id)
 UNION ALL
 SELECT 'platform_admin_role' AS category, count(*)::bigint AS matched FROM internal.ua_platform_admins x, target WHERE (x.user_id=target.id)
)
SELECT jsonb_build_object(
 'account_exists', EXISTS(SELECT 1 FROM auth.users, target WHERE auth.users.id=target.id),
 'profile_role', (SELECT p.role::text FROM public.profiles p,target WHERE p.id=target.id),
 'direct_reference_counts',(SELECT jsonb_object_agg(category,matched ORDER BY category) FROM direct_counts),
 'risk_counts',(SELECT jsonb_object_agg(category,matched ORDER BY category) FROM risk_counts),
 'manual_review_required',true,
 'deletion_executed',false
) AS preflight;
ROLLBACK;
