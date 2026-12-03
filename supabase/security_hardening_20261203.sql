-- SECURITY HARDENING | 2026-12-03
-- Applied to production Supabase as: ua_security_remove_client_truncate_and_unconsented_athlete_link
-- Do not rerun without validating any future privilege changes.
-- PostgreSQL RLS does not constrain TRUNCATE; client roles should never receive this privilege.
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;

-- Only an explicitly accepted one-use coach invitation or a verified founder payment approval may
-- attach a student. These flows run privileged SQL with their own account/consent checks.
revoke insert on table public.athlete_coaches from authenticated, anon;

-- Retired RPC linked existing student accounts from their email without student approval.
revoke execute on function public.coach_add_athlete_by_email(text) from public, anon, authenticated;
