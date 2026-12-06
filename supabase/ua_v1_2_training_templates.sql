-- Undefined Athletics 1.1/1.2 - private reusable coach training templates.
CREATE TABLE IF NOT EXISTS public.ua_training_templates(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 coach_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 title text NOT NULL CHECK(length(btrim(title)) BETWEEN 2 AND 120),
 notes text NOT NULL DEFAULT '' CHECK(length(notes)<=4000),
 plan_data jsonb NOT NULL CHECK(jsonb_typeof(plan_data)='array'),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ua_training_templates_coach_idx ON public.ua_training_templates(coach_id,updated_at DESC);
ALTER TABLE public.ua_training_templates ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ua_training_templates FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.ua_training_templates TO authenticated;
CREATE POLICY ua_training_templates_read ON public.ua_training_templates FOR SELECT TO authenticated
 USING(coach_id=(SELECT auth.uid()));
CREATE POLICY ua_training_templates_insert ON public.ua_training_templates FOR INSERT TO authenticated
 WITH CHECK(coach_id=(SELECT auth.uid()) AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=(SELECT auth.uid()) AND p.role='coach' AND p.status='active'));
CREATE POLICY ua_training_templates_update ON public.ua_training_templates FOR UPDATE TO authenticated
 USING(coach_id=(SELECT auth.uid()))
 WITH CHECK(coach_id=(SELECT auth.uid()) AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=(SELECT auth.uid()) AND p.role='coach' AND p.status='active'));
CREATE POLICY ua_training_templates_delete ON public.ua_training_templates FOR DELETE TO authenticated
 USING(coach_id=(SELECT auth.uid()));
