-- Allow signed-in users to access coaching plan tables.
-- Row Level Security policies still restrict access to assigned coach/athlete records.
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.training_plans to authenticated;
grant select, insert, update, delete on table public.nutrition_plans to authenticated;
