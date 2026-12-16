-- Only isolated PRISMA Radar technical homologation. Apply after F1 + EVOLVE F3-F6.
-- No production grants; the runtime must not own these tables or bypass RLS.
CREATE TABLE public.prisma_radar_assessments (
  id uuid PRIMARY KEY,
  tenant_id text NOT NULL,
  objective_id text NOT NULL,
  case_id text NOT NULL,
  scope text NOT NULL CHECK (length(trim(scope)) BETWEEN 1 AND 160),
  period_start date NOT NULL,
  period_end date NOT NULL CHECK (period_end >= period_start),
  model_version text NOT NULL,
  calculation_version text NOT NULL,
  created_by text NOT NULL,
  idempotency_key uuid NOT NULL,
  content_hash text NOT NULL,
  observations jsonb NOT NULL CHECK (jsonb_typeof(observations) = 'array'),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id, objective_id, case_id) REFERENCES public.evolve_cases (tenant_id, objective_id, id),
  UNIQUE (tenant_id, objective_id, created_by, idempotency_key)
);
CREATE INDEX prisma_radar_history ON public.prisma_radar_assessments
  (tenant_id, objective_id, case_id, created_at DESC, id DESC);
ALTER TABLE public.prisma_radar_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prisma_radar_assessments FORCE ROW LEVEL SECURITY;
CREATE POLICY prisma_assess_read ON public.prisma_radar_assessments FOR SELECT USING (
  tenant_id = nullif(current_setting('app.tenant_id', true), '')
  AND objective_id = nullif(current_setting('app.objective_id', true), '')
  AND EXISTS (SELECT 1 FROM public.f1_assess_objective_reviewers AS r
   WHERE r.tenant_id = prisma_radar_assessments.tenant_id AND r.objective_id = prisma_radar_assessments.objective_id AND r.reviewer_id = nullif(current_setting('app.actor_id', true), '') AND r.active)
);
CREATE POLICY prisma_assess_insert ON public.prisma_radar_assessments FOR INSERT WITH CHECK (
  tenant_id = nullif(current_setting('app.tenant_id', true), '')
  AND objective_id = nullif(current_setting('app.objective_id', true), '')
  AND created_by = nullif(current_setting('app.actor_id', true), '')
  AND EXISTS (SELECT 1 FROM public.f1_assess_objective_reviewers AS r
   WHERE r.tenant_id = prisma_radar_assessments.tenant_id AND r.objective_id = prisma_radar_assessments.objective_id
     AND r.reviewer_id = prisma_radar_assessments.created_by AND r.reviewer_id = nullif(current_setting('app.actor_id', true), '') AND r.active)
);
-- Only SELECT / INSERT grants to the reviewed runtime; intentionally no UPDATE or DELETE policy.
