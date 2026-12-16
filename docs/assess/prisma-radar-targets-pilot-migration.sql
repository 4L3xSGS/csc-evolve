-- Append-only planning targets for the isolated radar pilot; never updates an assessment.
ALTER TABLE public.prisma_radar_assessments ADD UNIQUE (tenant_id,objective_id,id);
CREATE TABLE public.prisma_radar_target_versions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id text NOT NULL,
  objective_id text NOT NULL,
  assessment_id uuid NOT NULL,
  created_by text NOT NULL,
  idempotency_key uuid NOT NULL,
  targets jsonb NOT NULL CHECK(jsonb_typeof(targets)='object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (tenant_id,objective_id,assessment_id) REFERENCES public.prisma_radar_assessments(tenant_id,objective_id,id),
  UNIQUE (tenant_id,objective_id,assessment_id,created_by,idempotency_key)
);
CREATE INDEX prisma_target_latest ON public.prisma_radar_target_versions(tenant_id,objective_id,assessment_id,id DESC);
ALTER TABLE public.prisma_radar_target_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prisma_radar_target_versions FORCE ROW LEVEL SECURITY;
CREATE POLICY prisma_targets_read ON public.prisma_radar_target_versions FOR SELECT USING (
  tenant_id=nullif(current_setting('app.tenant_id',true),'') AND objective_id=nullif(current_setting('app.objective_id',true),'')
  AND EXISTS (SELECT 1 FROM public.prisma_radar_assessments AS a
     WHERE a.tenant_id=prisma_radar_target_versions.tenant_id AND a.objective_id=prisma_radar_target_versions.objective_id
       AND a.id=prisma_radar_target_versions.assessment_id)
);
CREATE POLICY prisma_targets_insert ON public.prisma_radar_target_versions FOR INSERT WITH CHECK (
  tenant_id=nullif(current_setting('app.tenant_id',true),'') AND objective_id=nullif(current_setting('app.objective_id',true),'')
  AND created_by=nullif(current_setting('app.actor_id',true),'')
  AND EXISTS (SELECT 1 FROM public.prisma_radar_assessments AS a
     WHERE a.tenant_id=prisma_radar_target_versions.tenant_id AND a.objective_id=prisma_radar_target_versions.objective_id
       AND a.id=prisma_radar_target_versions.assessment_id)
);
