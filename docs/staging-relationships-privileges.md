# Staging relationship privilege alignment — 10 Dec 2026

- Production `public.athlete_coaches` already denied table INSERT to `authenticated` users.
- Staging allowed that privilege, allowing direct coach-athlete linking when RLS conditions were met without an invitation acceptance.
- On staging, ran `REVOKE INSERT ON public.athlete_coaches FROM authenticated`.
- Verified authenticated no longer has INSERT; SELECT remains enabled and protected by the existing RLS policies.
- Production permissions remained unchanged.
- Privileged invite RPC `accept_coach_invite` is SECURITY DEFINER and remains executable for authenticated users. Verify real invitation acceptance on staging before treating invitation flow as fully tested.
- Neither production nor staging student records were modified.
