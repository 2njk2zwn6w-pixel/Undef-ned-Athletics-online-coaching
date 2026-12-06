-- Disable obsolete coach SaaS administrator RPCs; student-coaching RPCs remain active.
-- Already applied to the connected Supabase production project on 2026-12-05.
revoke execute on function public.ua_admin_payment_queue() from public, anon, authenticated;
revoke execute on function public.ua_admin_review_payment(uuid, boolean) from public, anon, authenticated;
