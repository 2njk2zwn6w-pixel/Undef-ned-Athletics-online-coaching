-- Staging review only. No production writes; no account is deleted by this migration.
create table public.ua_account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  requested_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending','processing','completed','declined')),
  resolved_at timestamptz
);
create unique index ua_account_deletion_one_pending on public.ua_account_deletion_requests(user_id) where status in ('pending','processing');
create index ua_account_deletion_user_idx on public.ua_account_deletion_requests(user_id);
alter table public.ua_account_deletion_requests enable row level security;
revoke all on public.ua_account_deletion_requests from anon, authenticated;
grant select on public.ua_account_deletion_requests to authenticated;
grant insert(user_id) on public.ua_account_deletion_requests to authenticated;
create policy ua_deletion_read_own on public.ua_account_deletion_requests for select to authenticated using ((select auth.uid()) = user_id);
create policy ua_deletion_request_own on public.ua_account_deletion_requests for insert to authenticated with check ((select auth.uid()) = user_id and status = 'pending' and resolved_at is null);
