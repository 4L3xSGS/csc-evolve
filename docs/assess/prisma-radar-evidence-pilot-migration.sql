-- After PRISMA assessment/targets. Existing unbound draft references are not backfilled.
CREATE UNIQUE INDEX IF NOT EXISTS evolve_evidence_prisma_scope ON public.evolve_evidence(tenant_id,objective_id,case_id,id);
ALTER TABLE public.prisma_radar_assessments ADD UNIQUE(tenant_id,objective_id,case_id,id);
CREATE TABLE public.prisma_radar_criterion_evidence (
 tenant_id text NOT NULL, objective_id text NOT NULL, case_id text NOT NULL, assessment_id uuid NOT NULL,
 criterion_id text NOT NULL CHECK(criterion_id ~ '^P(0[1-9]|1[0-2])$'), evidence_id text NOT NULL, evidence_ref text NOT NULL,
 PRIMARY KEY (assessment_id,criterion_id,evidence_id),
 FOREIGN KEY(tenant_id,objective_id,case_id,assessment_id) REFERENCES public.prisma_radar_assessments(tenant_id,objective_id,case_id,id),
 FOREIGN KEY(tenant_id,objective_id,case_id,evidence_id) REFERENCES public.evolve_evidence(tenant_id,objective_id,case_id,id)
);
ALTER TABLE public.prisma_radar_criterion_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prisma_radar_criterion_evidence FORCE ROW LEVEL SECURITY;
CREATE POLICY prisma_criterion_evidence_read ON public.prisma_radar_criterion_evidence FOR SELECT USING(
 tenant_id=nullif(current_setting('app.tenant_id',true),'') AND objective_id=nullif(current_setting('app.objective_id',true),'')
 AND EXISTS (SELECT 1 FROM public.prisma_radar_assessments a WHERE a.id=prisma_radar_criterion_evidence.assessment_id
  AND a.tenant_id=prisma_radar_criterion_evidence.tenant_id AND a.objective_id=prisma_radar_criterion_evidence.objective_id)
);
CREATE POLICY prisma_criterion_evidence_insert ON public.prisma_radar_criterion_evidence FOR INSERT WITH CHECK(
 tenant_id=nullif(current_setting('app.tenant_id',true),'') AND objective_id=nullif(current_setting('app.objective_id',true),'')
 AND EXISTS (SELECT 1 FROM public.prisma_radar_assessments a WHERE a.id=prisma_radar_criterion_evidence.assessment_id
  AND a.tenant_id=prisma_radar_criterion_evidence.tenant_id AND a.objective_id=prisma_radar_criterion_evidence.objective_id
  AND a.created_by=nullif(current_setting('app.actor_id',true),''))
);
