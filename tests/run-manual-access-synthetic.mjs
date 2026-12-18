import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const dependency = process.env.UA_PGLITE_MODULE || '@electric-sql/pglite';
const { PGlite } = await import(dependency);
const db = new PGlite();

try {
  // A fresh in-memory PostgreSQL instance with only the minimal existing app relations.
  await db.exec(`
   create role authenticated; create role anon;
   create schema auth; create schema internal;
   grant usage on schema auth to authenticated;
   create function auth.uid() returns uuid stable language sql
   as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
   create table auth.users(id uuid primary key,email text,aud text,role text,created_at timestamptz,updated_at timestamptz);
   create table public.profiles(id uuid references auth.users primary key,role text,status text);
   create table public.athlete_coaches(coach_id uuid references public.profiles,athlete_id uuid references public.profiles,unique(coach_id,athlete_id));
   create table internal.ua_platform_admins(user_id uuid primary key references auth.users);
   create function public.ua_is_platform_admin() returns boolean stable security definer set search_path='' language sql
   as $$ select auth.uid() is not null and exists(select 1 from internal.ua_platform_admins where user_id=auth.uid()) $$;
   create function public.is_assigned_athlete(p_athlete uuid) returns boolean stable security definer set search_path='' language sql
   as $$ select exists(select 1 from public.athlete_coaches where coach_id=auth.uid() and athlete_id=p_athlete) $$;
   alter table public.athlete_coaches enable row level security;
   create policy linked_read on public.athlete_coaches for select to authenticated using (coach_id=auth.uid() or athlete_id=auth.uid());
   alter table public.profiles enable row level security;
   create policy profile_read on public.profiles for select to authenticated using (id=auth.uid() or public.is_assigned_athlete(id)
     or exists (select 1 from public.athlete_coaches l where l.athlete_id=auth.uid() and l.coach_id=profiles.id));
   grant select on public.profiles, public.athlete_coaches to authenticated;
   create table public.ua_student_coaching_enrollments(athlete_id uuid);
   create table public.ua_student_coaching_requests(athlete_id uuid);
  `);
  const migration = await readFile(new URL('../supabase/student_manual_coaching_access.sql', import.meta.url), 'utf-8');
  const checks = await readFile(new URL('../supabase/student_manual_coaching_access_synthetic_test.sql', import.meta.url), 'utf-8');
  assert.ok(migration.trimEnd().endsWith('commit;'));
  await db.exec(migration.trimEnd().slice(0, -7) + checks + '\nrollback;');
  const status = await db.query("select to_regclass('public.ua_student_manual_coaching_access') is null as rolled_back");
  assert.equal(status.rows[0].rolled_back, true);
  console.log('Synthetic Postgres: founder grant, athlete read, unrelated coach isolation, revocation, no payment writes, rollback verified.');
} finally {
  await db.close();
}
