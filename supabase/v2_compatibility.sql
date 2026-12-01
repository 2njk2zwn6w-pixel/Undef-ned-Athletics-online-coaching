-- Existing V2 data structures, captured from the authorized project.
-- Run after schema.sql. Idempotent; no accounts or records are removed.

create table if not exists public."body_measurements" (
  "id" uuid not null default gen_random_uuid(),
  "athlete_id" uuid not null,
  "recorded_by" uuid,
  "measured_on" date not null default CURRENT_DATE,
  "body_weight_kg" numeric(6,2) not null,
  "waist_cm" numeric(6,2),
  "chest_cm" numeric(6,2),
  "arm_cm" numeric(6,2),
  "leg_cm" numeric(6,2),
  "hip_cm" numeric(6,2),
  "coach_evaluation_note" text,
  "created_at" timestamp with time zone not null default now()
);
alter table public."body_measurements" add column if not exists "id" uuid not null default gen_random_uuid();
alter table public."body_measurements" add column if not exists "athlete_id" uuid not null;
alter table public."body_measurements" add column if not exists "recorded_by" uuid;
alter table public."body_measurements" add column if not exists "measured_on" date not null default CURRENT_DATE;
alter table public."body_measurements" add column if not exists "body_weight_kg" numeric(6,2) not null;
alter table public."body_measurements" add column if not exists "waist_cm" numeric(6,2);
alter table public."body_measurements" add column if not exists "chest_cm" numeric(6,2);
alter table public."body_measurements" add column if not exists "arm_cm" numeric(6,2);
alter table public."body_measurements" add column if not exists "leg_cm" numeric(6,2);
alter table public."body_measurements" add column if not exists "hip_cm" numeric(6,2);
alter table public."body_measurements" add column if not exists "coach_evaluation_note" text;
alter table public."body_measurements" add column if not exists "created_at" timestamp with time zone not null default now();
create table if not exists public."check_ins" (
  "id" uuid not null default gen_random_uuid(),
  "athlete_id" uuid not null,
  "coach_id" uuid not null,
  "check_in_date" date not null default CURRENT_DATE,
  "body_weight" numeric(6,2),
  "waist_cm" numeric(6,2),
  "steps" integer,
  "cardio_minutes" integer,
  "water_liters" numeric(4,2),
  "notes" text,
  "created_at" timestamp with time zone not null default now(),
  "chest_cm" numeric(6,2),
  "arm_cm" numeric(6,2),
  "leg_cm" numeric(6,2),
  "nutrition_adherence" integer not null default 8,
  "training_adherence" integer not null default 8,
  "sleep_hours_avg" numeric(4,2) not null default 7.5,
  "photo_ids" jsonb not null default '[]'::jsonb,
  "status" text not null default 'pending'::text,
  "coach_feedback" text not null default ''::text,
  "reviewed_at" timestamp with time zone
);
alter table public."check_ins" add column if not exists "id" uuid not null default gen_random_uuid();
alter table public."check_ins" add column if not exists "athlete_id" uuid not null;
alter table public."check_ins" add column if not exists "coach_id" uuid not null;
alter table public."check_ins" add column if not exists "check_in_date" date not null default CURRENT_DATE;
alter table public."check_ins" add column if not exists "body_weight" numeric(6,2);
alter table public."check_ins" add column if not exists "waist_cm" numeric(6,2);
alter table public."check_ins" add column if not exists "steps" integer;
alter table public."check_ins" add column if not exists "cardio_minutes" integer;
alter table public."check_ins" add column if not exists "water_liters" numeric(4,2);
alter table public."check_ins" add column if not exists "notes" text;
alter table public."check_ins" add column if not exists "created_at" timestamp with time zone not null default now();
alter table public."check_ins" add column if not exists "chest_cm" numeric(6,2);
alter table public."check_ins" add column if not exists "arm_cm" numeric(6,2);
alter table public."check_ins" add column if not exists "leg_cm" numeric(6,2);
alter table public."check_ins" add column if not exists "nutrition_adherence" integer not null default 8;
alter table public."check_ins" add column if not exists "training_adherence" integer not null default 8;
alter table public."check_ins" add column if not exists "sleep_hours_avg" numeric(4,2) not null default 7.5;
alter table public."check_ins" add column if not exists "photo_ids" jsonb not null default '[]'::jsonb;
alter table public."check_ins" add column if not exists "status" text not null default 'pending'::text;
alter table public."check_ins" add column if not exists "coach_feedback" text not null default ''::text;
alter table public."check_ins" add column if not exists "reviewed_at" timestamp with time zone;
create table if not exists public."coach_notes" (
  "id" uuid not null default gen_random_uuid(),
  "coach_id" uuid not null,
  "athlete_id" uuid not null,
  "note" text not null default ''::text,
  "created_at" timestamp with time zone not null default now(),
  "updated_at" timestamp with time zone not null default now()
);
alter table public."coach_notes" add column if not exists "id" uuid not null default gen_random_uuid();
alter table public."coach_notes" add column if not exists "coach_id" uuid not null;
alter table public."coach_notes" add column if not exists "athlete_id" uuid not null;
alter table public."coach_notes" add column if not exists "note" text not null default ''::text;
alter table public."coach_notes" add column if not exists "created_at" timestamp with time zone not null default now();
alter table public."coach_notes" add column if not exists "updated_at" timestamp with time zone not null default now();
create table if not exists public."daily_logs" (
  "id" uuid not null default gen_random_uuid(),
  "athlete_id" uuid not null,
  "log_date" date not null default CURRENT_DATE,
  "water_liters" numeric(4,2) not null default 0,
  "steps" integer not null default 0,
  "cardio_minutes" integer not null default 0,
  "sleep_hours" numeric(4,2) not null default 0,
  "notes" text not null default ''::text,
  "created_at" timestamp with time zone not null default now(),
  "updated_at" timestamp with time zone not null default now()
);
alter table public."daily_logs" add column if not exists "id" uuid not null default gen_random_uuid();
alter table public."daily_logs" add column if not exists "athlete_id" uuid not null;
alter table public."daily_logs" add column if not exists "log_date" date not null default CURRENT_DATE;
alter table public."daily_logs" add column if not exists "water_liters" numeric(4,2) not null default 0;
alter table public."daily_logs" add column if not exists "steps" integer not null default 0;
alter table public."daily_logs" add column if not exists "cardio_minutes" integer not null default 0;
alter table public."daily_logs" add column if not exists "sleep_hours" numeric(4,2) not null default 0;
alter table public."daily_logs" add column if not exists "notes" text not null default ''::text;
alter table public."daily_logs" add column if not exists "created_at" timestamp with time zone not null default now();
alter table public."daily_logs" add column if not exists "updated_at" timestamp with time zone not null default now();
create table if not exists public."messages" (
  "id" uuid not null default gen_random_uuid(),
  "sender_id" uuid not null,
  "receiver_id" uuid not null,
  "body" text not null,
  "read_at" timestamp with time zone,
  "created_at" timestamp with time zone not null default now()
);
alter table public."messages" add column if not exists "id" uuid not null default gen_random_uuid();
alter table public."messages" add column if not exists "sender_id" uuid not null;
alter table public."messages" add column if not exists "receiver_id" uuid not null;
alter table public."messages" add column if not exists "body" text not null;
alter table public."messages" add column if not exists "read_at" timestamp with time zone;
alter table public."messages" add column if not exists "created_at" timestamp with time zone not null default now();
create table if not exists public."profiles" (
  "id" uuid not null,
  "email" text,
  "full_name" text,
  "role" text not null default 'athlete'::text,
  "created_at" timestamp with time zone not null default now(),
  "updated_at" timestamp with time zone not null default now(),
  "status" text not null default 'active'::text,
  "height_cm" numeric(5,1),
  "weight_kg" numeric(6,2),
  "age" integer,
  "goal" text not null default ''::text,
  "start_date" date not null default CURRENT_DATE,
  "daily_step_target" integer not null default 10000,
  "daily_cardio_target_min" integer not null default 30,
  "daily_water_target_l" numeric(4,2) not null default 3.5
);
alter table public."profiles" add column if not exists "id" uuid not null;
alter table public."profiles" add column if not exists "email" text;
alter table public."profiles" add column if not exists "full_name" text;
alter table public."profiles" add column if not exists "role" text not null default 'athlete'::text;
alter table public."profiles" add column if not exists "created_at" timestamp with time zone not null default now();
alter table public."profiles" add column if not exists "updated_at" timestamp with time zone not null default now();
alter table public."profiles" add column if not exists "status" text not null default 'active'::text;
alter table public."profiles" add column if not exists "height_cm" numeric(5,1);
alter table public."profiles" add column if not exists "weight_kg" numeric(6,2);
alter table public."profiles" add column if not exists "age" integer;
alter table public."profiles" add column if not exists "goal" text not null default ''::text;
alter table public."profiles" add column if not exists "start_date" date not null default CURRENT_DATE;
alter table public."profiles" add column if not exists "daily_step_target" integer not null default 10000;
alter table public."profiles" add column if not exists "daily_cardio_target_min" integer not null default 30;
alter table public."profiles" add column if not exists "daily_water_target_l" numeric(4,2) not null default 3.5;
create table if not exists public."progress_photos" (
  "id" uuid not null default gen_random_uuid(),
  "athlete_id" uuid not null,
  "coach_id" uuid,
  "taken_on" date not null default CURRENT_DATE,
  "angle" text not null,
  "storage_path" text not null,
  "file_name" text not null,
  "mime_type" text not null default 'image/jpeg'::text,
  "file_size_bytes" integer not null default 0,
  "note" text,
  "created_at" timestamp with time zone not null default now()
);
alter table public."progress_photos" add column if not exists "id" uuid not null default gen_random_uuid();
alter table public."progress_photos" add column if not exists "athlete_id" uuid not null;
alter table public."progress_photos" add column if not exists "coach_id" uuid;
alter table public."progress_photos" add column if not exists "taken_on" date not null default CURRENT_DATE;
alter table public."progress_photos" add column if not exists "angle" text not null;
alter table public."progress_photos" add column if not exists "storage_path" text not null;
alter table public."progress_photos" add column if not exists "file_name" text not null;
alter table public."progress_photos" add column if not exists "mime_type" text not null default 'image/jpeg'::text;
alter table public."progress_photos" add column if not exists "file_size_bytes" integer not null default 0;
alter table public."progress_photos" add column if not exists "note" text;
alter table public."progress_photos" add column if not exists "created_at" timestamp with time zone not null default now();
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.body_measurements'::regclass and conname='body_measurements_athlete_id_fkey') then
    alter table public."body_measurements" add constraint "body_measurements_athlete_id_fkey" FOREIGN KEY (athlete_id) REFERENCES profiles(id) ON DELETE CASCADE;
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.body_measurements'::regclass and conname='body_measurements_body_weight_kg_check') then
    alter table public."body_measurements" add constraint "body_measurements_body_weight_kg_check" CHECK ((body_weight_kg > (0)::numeric));
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.body_measurements'::regclass and conname='body_measurements_pkey') then
    alter table public."body_measurements" add constraint "body_measurements_pkey" PRIMARY KEY (id);
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.body_measurements'::regclass and conname='body_measurements_recorded_by_fkey') then
    alter table public."body_measurements" add constraint "body_measurements_recorded_by_fkey" FOREIGN KEY (recorded_by) REFERENCES profiles(id) ON DELETE SET NULL;
  end if;
end $constraint$;
alter table public."body_measurements" enable row level security;
drop policy if exists "body_measurements_read" on public."body_measurements";
create policy "body_measurements_read" on public."body_measurements" for SELECT to "authenticated" using (((athlete_id = auth.uid()) OR is_assigned_athlete(athlete_id)));
drop policy if exists "body_measurements_insert" on public."body_measurements";
create policy "body_measurements_insert" on public."body_measurements" for INSERT to "authenticated" with check (((recorded_by = auth.uid()) AND (((athlete_id = auth.uid()) AND (coach_evaluation_note IS NULL)) OR is_assigned_athlete(athlete_id))));
drop policy if exists "body_measurements_coach_update" on public."body_measurements";
create policy "body_measurements_coach_update" on public."body_measurements" for UPDATE to "authenticated" using (is_assigned_athlete(athlete_id)) with check (is_assigned_athlete(athlete_id));
CREATE INDEX IF NOT EXISTS body_measurements_athlete_date_idx ON public.body_measurements USING btree (athlete_id, measured_on DESC);
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.check_ins'::regclass and conname='check_ins_athlete_id_fkey') then
    alter table public."check_ins" add constraint "check_ins_athlete_id_fkey" FOREIGN KEY (athlete_id) REFERENCES profiles(id) ON DELETE CASCADE;
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.check_ins'::regclass and conname='check_ins_coach_id_fkey') then
    alter table public."check_ins" add constraint "check_ins_coach_id_fkey" FOREIGN KEY (coach_id) REFERENCES profiles(id) ON DELETE CASCADE;
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.check_ins'::regclass and conname='check_ins_nutrition_adherence_check') then
    alter table public."check_ins" add constraint "check_ins_nutrition_adherence_check" CHECK (((nutrition_adherence >= 1) AND (nutrition_adherence <= 10)));
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.check_ins'::regclass and conname='check_ins_pkey') then
    alter table public."check_ins" add constraint "check_ins_pkey" PRIMARY KEY (id);
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.check_ins'::regclass and conname='check_ins_status_check') then
    alter table public."check_ins" add constraint "check_ins_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'reviewed'::text])));
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.check_ins'::regclass and conname='check_ins_training_adherence_check') then
    alter table public."check_ins" add constraint "check_ins_training_adherence_check" CHECK (((training_adherence >= 1) AND (training_adherence <= 10)));
  end if;
end $constraint$;
alter table public."check_ins" enable row level security;
drop policy if exists "check_ins_participant_read" on public."check_ins";
create policy "check_ins_participant_read" on public."check_ins" for SELECT to "authenticated" using (((athlete_id = auth.uid()) OR (coach_id = auth.uid())));
drop policy if exists "check_ins_athlete_insert" on public."check_ins";
create policy "check_ins_athlete_insert" on public."check_ins" for INSERT to "authenticated" with check (((athlete_id = auth.uid()) AND (EXISTS ( SELECT 1
   FROM athlete_coaches ac
  WHERE ((ac.athlete_id = auth.uid()) AND (ac.coach_id = check_ins.coach_id)))) AND (status = 'pending'::text) AND (coach_feedback = ''::text) AND (reviewed_at IS NULL)));
drop policy if exists "check_ins_athlete_update" on public."check_ins";
create policy "check_ins_athlete_update" on public."check_ins" for UPDATE to "authenticated" using ((athlete_id = auth.uid())) with check (((athlete_id = auth.uid()) AND (EXISTS ( SELECT 1
   FROM athlete_coaches ac
  WHERE ((ac.athlete_id = auth.uid()) AND (ac.coach_id = check_ins.coach_id))))));
drop policy if exists "check_ins_coach_review" on public."check_ins";
create policy "check_ins_coach_review" on public."check_ins" for UPDATE to "authenticated" using (((coach_id = auth.uid()) AND is_assigned_athlete(athlete_id))) with check (((coach_id = auth.uid()) AND is_assigned_athlete(athlete_id)));
CREATE INDEX IF NOT EXISTS check_ins_athlete_date_idx ON public.check_ins USING btree (athlete_id, check_in_date DESC);
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.coach_notes'::regclass and conname='coach_notes_athlete_id_fkey') then
    alter table public."coach_notes" add constraint "coach_notes_athlete_id_fkey" FOREIGN KEY (athlete_id) REFERENCES profiles(id) ON DELETE CASCADE;
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.coach_notes'::regclass and conname='coach_notes_coach_id_athlete_id_key') then
    alter table public."coach_notes" add constraint "coach_notes_coach_id_athlete_id_key" UNIQUE (coach_id, athlete_id);
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.coach_notes'::regclass and conname='coach_notes_coach_id_fkey') then
    alter table public."coach_notes" add constraint "coach_notes_coach_id_fkey" FOREIGN KEY (coach_id) REFERENCES profiles(id) ON DELETE CASCADE;
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.coach_notes'::regclass and conname='coach_notes_pkey') then
    alter table public."coach_notes" add constraint "coach_notes_pkey" PRIMARY KEY (id);
  end if;
end $constraint$;
alter table public."coach_notes" enable row level security;
drop policy if exists "coach_notes_coach_only" on public."coach_notes";
create policy "coach_notes_coach_only" on public."coach_notes" for ALL to "authenticated" using (((coach_id = auth.uid()) AND is_assigned_athlete(athlete_id))) with check (((coach_id = auth.uid()) AND is_assigned_athlete(athlete_id)));
CREATE INDEX IF NOT EXISTS coach_notes_lookup_idx ON public.coach_notes USING btree (coach_id, athlete_id);
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.daily_logs'::regclass and conname='daily_logs_athlete_id_fkey') then
    alter table public."daily_logs" add constraint "daily_logs_athlete_id_fkey" FOREIGN KEY (athlete_id) REFERENCES profiles(id) ON DELETE CASCADE;
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.daily_logs'::regclass and conname='daily_logs_athlete_id_log_date_key') then
    alter table public."daily_logs" add constraint "daily_logs_athlete_id_log_date_key" UNIQUE (athlete_id, log_date);
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.daily_logs'::regclass and conname='daily_logs_cardio_minutes_check') then
    alter table public."daily_logs" add constraint "daily_logs_cardio_minutes_check" CHECK ((cardio_minutes >= 0));
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.daily_logs'::regclass and conname='daily_logs_pkey') then
    alter table public."daily_logs" add constraint "daily_logs_pkey" PRIMARY KEY (id);
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.daily_logs'::regclass and conname='daily_logs_sleep_hours_check') then
    alter table public."daily_logs" add constraint "daily_logs_sleep_hours_check" CHECK (((sleep_hours >= (0)::numeric) AND (sleep_hours <= (24)::numeric)));
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.daily_logs'::regclass and conname='daily_logs_steps_check') then
    alter table public."daily_logs" add constraint "daily_logs_steps_check" CHECK ((steps >= 0));
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.daily_logs'::regclass and conname='daily_logs_water_liters_check') then
    alter table public."daily_logs" add constraint "daily_logs_water_liters_check" CHECK ((water_liters >= (0)::numeric));
  end if;
end $constraint$;
alter table public."daily_logs" enable row level security;
drop policy if exists "daily_logs_read" on public."daily_logs";
create policy "daily_logs_read" on public."daily_logs" for SELECT to "authenticated" using (((athlete_id = auth.uid()) OR is_assigned_athlete(athlete_id)));
drop policy if exists "daily_logs_athlete_write" on public."daily_logs";
create policy "daily_logs_athlete_write" on public."daily_logs" for ALL to "authenticated" using ((athlete_id = auth.uid())) with check ((athlete_id = auth.uid()));
CREATE INDEX IF NOT EXISTS daily_logs_athlete_date_idx ON public.daily_logs USING btree (athlete_id, log_date DESC);
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.messages'::regclass and conname='messages_check') then
    alter table public."messages" add constraint "messages_check" CHECK ((sender_id <> receiver_id));
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.messages'::regclass and conname='messages_pkey') then
    alter table public."messages" add constraint "messages_pkey" PRIMARY KEY (id);
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.messages'::regclass and conname='messages_receiver_id_fkey') then
    alter table public."messages" add constraint "messages_receiver_id_fkey" FOREIGN KEY (receiver_id) REFERENCES profiles(id) ON DELETE CASCADE;
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.messages'::regclass and conname='messages_sender_id_fkey') then
    alter table public."messages" add constraint "messages_sender_id_fkey" FOREIGN KEY (sender_id) REFERENCES profiles(id) ON DELETE CASCADE;
  end if;
end $constraint$;
alter table public."messages" enable row level security;
drop policy if exists "messages_read_pair" on public."messages";
create policy "messages_read_pair" on public."messages" for SELECT to "authenticated" using (((sender_id = auth.uid()) OR (receiver_id = auth.uid())));
drop policy if exists "messages_receiver_mark_read" on public."messages";
create policy "messages_receiver_mark_read" on public."messages" for UPDATE to "authenticated" using ((receiver_id = auth.uid())) with check ((receiver_id = auth.uid()));
drop policy if exists "messages_send_as_self" on public."messages";
create policy "messages_send_as_self" on public."messages" for INSERT to "authenticated" with check (((sender_id = auth.uid()) AND (EXISTS ( SELECT 1
   FROM athlete_coaches ac
  WHERE (((ac.coach_id = messages.sender_id) AND (ac.athlete_id = messages.receiver_id)) OR ((ac.athlete_id = messages.sender_id) AND (ac.coach_id = messages.receiver_id)))))));
CREATE INDEX IF NOT EXISTS messages_pair_idx ON public.messages USING btree (sender_id, receiver_id, created_at DESC);
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.profiles'::regclass and conname='profiles_id_fkey') then
    alter table public."profiles" add constraint "profiles_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.profiles'::regclass and conname='profiles_pkey') then
    alter table public."profiles" add constraint "profiles_pkey" PRIMARY KEY (id);
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.profiles'::regclass and conname='profiles_role_check') then
    alter table public."profiles" add constraint "profiles_role_check" CHECK ((role = ANY (ARRAY['coach'::text, 'athlete'::text])));
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.profiles'::regclass and conname='profiles_status_check') then
    alter table public."profiles" add constraint "profiles_status_check" CHECK ((status = ANY (ARRAY['active'::text, 'inactive'::text])));
  end if;
end $constraint$;
alter table public."profiles" enable row level security;
drop policy if exists "profiles_read_self_or_assigned_coach" on public."profiles";
create policy "profiles_read_self_or_assigned_coach" on public."profiles" for SELECT to "authenticated" using (((id = auth.uid()) OR is_assigned_athlete(id) OR (EXISTS ( SELECT 1
   FROM athlete_coaches ac
  WHERE ((ac.athlete_id = auth.uid()) AND (ac.coach_id = profiles.id))))));
drop policy if exists "profiles_update_self" on public."profiles";
create policy "profiles_update_self" on public."profiles" for UPDATE to "authenticated" using ((id = auth.uid())) with check ((id = auth.uid()));
drop policy if exists "profiles_coach_update_assigned" on public."profiles";
create policy "profiles_coach_update_assigned" on public."profiles" for UPDATE to "authenticated" using (is_assigned_athlete(id)) with check (is_assigned_athlete(id));
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.progress_photos'::regclass and conname='progress_photos_angle_check') then
    alter table public."progress_photos" add constraint "progress_photos_angle_check" CHECK ((angle = ANY (ARRAY['front'::text, 'side'::text, 'back'::text])));
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.progress_photos'::regclass and conname='progress_photos_athlete_id_fkey') then
    alter table public."progress_photos" add constraint "progress_photos_athlete_id_fkey" FOREIGN KEY (athlete_id) REFERENCES profiles(id) ON DELETE CASCADE;
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.progress_photos'::regclass and conname='progress_photos_coach_id_fkey') then
    alter table public."progress_photos" add constraint "progress_photos_coach_id_fkey" FOREIGN KEY (coach_id) REFERENCES profiles(id) ON DELETE SET NULL;
  end if;
end $constraint$;
do $constraint$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.progress_photos'::regclass and conname='progress_photos_pkey') then
    alter table public."progress_photos" add constraint "progress_photos_pkey" PRIMARY KEY (id);
  end if;
end $constraint$;
alter table public."progress_photos" enable row level security;
drop policy if exists "progress_photos_read" on public."progress_photos";
create policy "progress_photos_read" on public."progress_photos" for SELECT to "authenticated" using (((athlete_id = auth.uid()) OR is_assigned_athlete(athlete_id)));
drop policy if exists "progress_photos_insert" on public."progress_photos";
create policy "progress_photos_insert" on public."progress_photos" for INSERT to "authenticated" with check (((athlete_id = auth.uid()) AND (storage_path ~~ ((auth.uid())::text || '/%'::text)) AND (strpos(storage_path, '..'::text) = 0) AND ((coach_id IS NULL) OR (EXISTS ( SELECT 1
   FROM athlete_coaches ac
  WHERE ((ac.athlete_id = auth.uid()) AND (ac.coach_id = progress_photos.coach_id)))))));
drop policy if exists "progress_photos_delete" on public."progress_photos";
create policy "progress_photos_delete" on public."progress_photos" for DELETE to "authenticated" using (((athlete_id = auth.uid()) OR is_assigned_athlete(athlete_id)));
CREATE INDEX IF NOT EXISTS progress_photos_athlete_date_idx ON public.progress_photos USING btree (athlete_id, taken_on DESC, created_at DESC);
CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if auth.uid() is null then
    if session_user = 'supabase_auth_admin'
       and new.role is not distinct from old.role
       and new.id is not distinct from old.id
       and new.created_at is not distinct from old.created_at then
      new.updated_at := now();
      return new;
    end if;

    if session_user in ('postgres', 'supabase_admin')
       and nullif(current_setting('request.jwt.claim.sub', true), '') is null
       and nullif(current_setting('request.jwt.claim.role', true), '') is null
       and (
         nullif(current_setting('request.jwt.claims', true), '') is null
         or btrim(current_setting('request.jwt.claims', true)) = '{}'
       ) then
      new.updated_at := now();
      return new;
    end if;

    raise exception 'Yetkisiz bağlamda profil güncellenemez.';
  end if;

  if new.role is distinct from old.role then
    raise exception 'Rol bilgisi istemci üzerinden değiştirilemez.';
  end if;

  if new.id is distinct from old.id
     or new.created_at is distinct from old.created_at then
    raise exception 'Profil kimlik alanları değiştirilemez.';
  end if;

  if new.email is distinct from old.email then
    raise exception 'E-posta adresi doğrudan profil üzerinden değiştirilemez.';
  end if;

  if auth.uid() = old.id and old.role is distinct from 'coach' then
    if new.status is distinct from old.status
       or new.start_date is distinct from old.start_date
       or new.daily_step_target is distinct from old.daily_step_target
       or new.daily_cardio_target_min is distinct from old.daily_cardio_target_min
       or new.daily_water_target_l is distinct from old.daily_water_target_l then
      raise exception 'Durum ve koç tarafından belirlenen günlük hedefler sporcu tarafından değiştirilemez.';
    end if;
  elsif auth.uid() <> old.id and not public.is_assigned_athlete(old.id) then
    raise exception 'Bu profili güncelleme yetkiniz yok.';
  end if;

  new.updated_at := now();
  return new;
end;
$function$
;
revoke all on function public.prevent_profile_role_escalation() from public,anon,authenticated;
drop trigger if exists "trg_prevent_profile_role_escalation" on public."profiles";
CREATE TRIGGER trg_prevent_profile_role_escalation BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION prevent_profile_role_escalation();
CREATE OR REPLACE FUNCTION public.enforce_check_in_update_permissions()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if auth.uid() is null then
    raise exception 'Haftalık kontrol güncellemesi için yetkili kullanıcı oturumu gereklidir.';
  end if;

  if new.id is distinct from old.id
     or new.athlete_id is distinct from old.athlete_id
     or new.coach_id is distinct from old.coach_id
     or new.created_at is distinct from old.created_at then
    raise exception 'Haftalık kontrol kimlik veya taraf bilgileri değiştirilemez.';
  end if;

  if auth.uid() = old.coach_id
     and exists (
       select 1 from public.athlete_coaches ac
       where ac.coach_id = auth.uid() and ac.athlete_id = old.athlete_id
     ) then
    if new.check_in_date is distinct from old.check_in_date
       or new.body_weight is distinct from old.body_weight
       or new.waist_cm is distinct from old.waist_cm
       or new.chest_cm is distinct from old.chest_cm
       or new.arm_cm is distinct from old.arm_cm
       or new.leg_cm is distinct from old.leg_cm
       or new.steps is distinct from old.steps
       or new.cardio_minutes is distinct from old.cardio_minutes
       or new.water_liters is distinct from old.water_liters
       or new.notes is distinct from old.notes
       or new.nutrition_adherence is distinct from old.nutrition_adherence
       or new.training_adherence is distinct from old.training_adherence
       or new.sleep_hours_avg is distinct from old.sleep_hours_avg
       or new.photo_ids is distinct from old.photo_ids then
      raise exception 'Koç değerlendirmesi sırasında sporcu ölçüm verileri değiştirilemez.';
    end if;
    return new;
  end if;

  if auth.uid() = old.athlete_id then
    if new.status is distinct from old.status
       or new.coach_feedback is distinct from old.coach_feedback
       or new.reviewed_at is distinct from old.reviewed_at then
      raise exception 'Haftalık kontrol değerlendirme alanları sporcu tarafından değiştirilemez.';
    end if;
    return new;
  end if;

  raise exception 'Bu haftalık kontrol kaydını güncelleme yetkiniz yok.';
end;
$function$
;
revoke all on function public.enforce_check_in_update_permissions() from public,anon,authenticated;
drop trigger if exists "trg_enforce_check_in_update_permissions" on public."check_ins";
CREATE TRIGGER trg_enforce_check_in_update_permissions BEFORE UPDATE ON public.check_ins FOR EACH ROW EXECUTE FUNCTION enforce_check_in_update_permissions();
CREATE OR REPLACE FUNCTION public.restrict_message_update_to_read_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.id is distinct from old.id
     or new.sender_id is distinct from old.sender_id
     or new.receiver_id is distinct from old.receiver_id
     or new.body is distinct from old.body
     or new.created_at is distinct from old.created_at then
    raise exception 'Mesaj içeriği veya taraflar değiştirilemez; yalnızca okundu bilgisi güncellenebilir.';
  end if;
  return new;
end;
$function$
;
revoke all on function public.restrict_message_update_to_read_at() from public,anon,authenticated;
drop trigger if exists "trg_restrict_message_update" on public."messages";
CREATE TRIGGER trg_restrict_message_update BEFORE UPDATE ON public.messages FOR EACH ROW EXECUTE FUNCTION restrict_message_update_to_read_at();
