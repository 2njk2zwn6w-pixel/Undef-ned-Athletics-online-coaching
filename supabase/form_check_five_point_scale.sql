-- Form Check uses a five-point rating scale for new submissions.
-- Preserve historic ten-point ratings rather than silently rewriting them.
ALTER TABLE public.check_ins
  ADD COLUMN IF NOT EXISTS adherence_scale integer NOT NULL DEFAULT 10;
ALTER TABLE public.check_ins
  ADD CONSTRAINT check_ins_adherence_scale_check
  CHECK (adherence_scale IN (5, 10));
ALTER TABLE public.check_ins
  ADD CONSTRAINT check_ins_adherence_values_fit_scale_check
  CHECK (training_adherence BETWEEN 1 AND adherence_scale
     AND nutrition_adherence BETWEEN 1 AND adherence_scale);
COMMENT ON COLUMN public.check_ins.adherence_scale IS
  'Rating denominator: 10 for historical submissions, 5 for new Form Check submissions.';
