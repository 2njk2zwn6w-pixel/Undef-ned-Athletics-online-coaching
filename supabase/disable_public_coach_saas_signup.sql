-- Undefined Athletics serves only its own online coaching clients.
-- Disable public coach trials and SaaS subscriptions while preserving owner data.
-- Applied to the connected Supabase project on 2026-12-05.
revoke execute on function public.ua_start_coach_trial() from public, anon, authenticated;
revoke execute on function public.ua_request_coach_plan(text, text) from public, anon, authenticated;
