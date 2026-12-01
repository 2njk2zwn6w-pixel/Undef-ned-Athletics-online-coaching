begin;
create table if not exists public.ua_v2_logs (
 id uuid primary key default gen_random_uuid(),
 athlete_id uuid not null references public.profiles(id) on delete cascade,
 kind text not null check(kind in ('set','meal','checkin')),
 entry_key text not null,
 log_date date not null,
 payload jsonb not null default '{}'::jsonb check(jsonb_typeof(payload)='object'),
 updated_at timestamptz not null default now(),
 unique(athlete_id,kind,entry_key,log_date)
);
alter table public.ua_v2_logs enable row level security;
revoke all on public.ua_v2_logs from anon;
grant select,insert,update,delete on public.ua_v2_logs to authenticated;
drop policy if exists ua_v2_read on public.ua_v2_logs;
create policy ua_v2_read on public.ua_v2_logs for select to authenticated using (athlete_id=auth.uid() or public.is_assigned_athlete(athlete_id));
drop policy if exists ua_v2_insert on public.ua_v2_logs;
create policy ua_v2_insert on public.ua_v2_logs for insert to authenticated with check (athlete_id=auth.uid());
drop policy if exists ua_v2_update on public.ua_v2_logs;
create policy ua_v2_update on public.ua_v2_logs for update to authenticated using (athlete_id=auth.uid()) with check (athlete_id=auth.uid());
drop policy if exists ua_v2_delete on public.ua_v2_logs;
create policy ua_v2_delete on public.ua_v2_logs for delete to authenticated using (athlete_id=auth.uid());
commit;
