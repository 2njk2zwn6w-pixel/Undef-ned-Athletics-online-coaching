# Undefined Online Coaching

Mobile-first coaching platform for Undefined Athletics. Built with Next.js 15, TypeScript, Supabase Auth and Postgres.

## Current implementation
- Premium black/gold responsive interface
- Supabase email/password sign-in and athlete self-registration
- Server-side protected dashboard
- Coach/athlete role-aware dashboard shell
- Initial Postgres schema and row-level security policies in `supabase/schema.sql`

## Required environment variables
Set these in Vercel for Production, Preview and Development:
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase Project URL
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Supabase publishable key (or legacy anon public key)

Never put a Supabase secret/service_role key in a `NEXT_PUBLIC_` variable or in GitHub.

## Database setup
1. Open Supabase → SQL Editor.
2. Open `supabase/schema.sql` in this repository, copy the full contents, paste into a new SQL query and run it.
3. Create your account at the deployed site's `/login` page.
4. Promote the first account to coach in SQL Editor (replace the email):
   ```sql
   update public.profiles set role = 'coach' where email = 'your@email.com';
   ```
5. After a new athlete registers, connect them to the coach (replace both emails):
   ```sql
   insert into public.athlete_coaches (coach_id, athlete_id)
   select c.id, a.id
   from public.profiles c
   cross join public.profiles a
   where c.email = 'coach@email.com'
     and a.email = 'athlete@email.com'
   on conflict (coach_id, athlete_id) do nothing;
   ```

New registrations default to the athlete role. Coach access must be granted by an administrator using SQL; it cannot be selected during public signup.

## Deployment
Vercel deploys from the connected GitHub default branch. After changing environment variables, redeploy the latest deployment. The app requires the database schema to be applied before profile-driven features can work.

## Planned modules
Athlete management, workout/nutrition plan editor, check-ins, measurements, progress photos, messaging and payment tracking.
