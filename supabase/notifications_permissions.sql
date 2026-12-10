-- Notification center needs SELECT to read notifications and UPDATE(read_at) to mark them read.
-- RLS policies notifications_read_own and notifications_mark_read_own limit both to auth.uid().
-- Never grant broad UPDATE: changing body, actor_id, user_id or title must remain impossible.
grant select on table public.notifications to authenticated;
revoke update on table public.notifications from authenticated;
grant update (read_at) on table public.notifications to authenticated;
-- No anon grants. Existing RLS remains enabled and unchanged.
