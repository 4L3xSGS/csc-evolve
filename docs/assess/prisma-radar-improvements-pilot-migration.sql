-- After assessment, reviews and (for AI-02) scoped A3/Architecture migrations. No production grants.
CREATE UNIQUE INDEX IF NOT EXISTS evolve_evidence_prisma_scope ON public.evolve_evidence (tenant_id,objective_id,case_id,id);
CREATE TABLE public.prisma_radar_improvements (
 id uuid PRIMARY KEY, tenant_id text NOT NULL, objective_id text NOT NULL, assessment_id uuid NOT NULL,
 case_id text NOT NULL, criterion_id text NOT NULL CHECK (criterion_id ~ '^P(0[1-9]|1[0-2])$'), evidence_id text NOT NULL,
 evidence_ref text NOT NULL, pain text NOT NULL CHECK(length(trim(pain)) BETWEEN 1 AND 500),
 action text NOT NULL CHECK(length(trim(action)) BETWEEN 1 AND 500),
 benefit text NOT NULL CHECK(length(trim(benefit)) BETWEEN 1 AND 500),
 additional_benefit text NOT NULL CHECK(length(additional_benefit)<=500),
 front text NOT NULL CHECK(front IN ('processos','tecnologia','capacitacao')),
 proposal_id uuid, proposal_version integer, step integer,
 created_by text NOT NULL, idempotency_key uuid NOT NULL, content_hash text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(tenant_id,objective_id,assessment_id) REFERENCES public.prisma_radar_assessments(tenant_id,objective_id,id),
 FOREIGN KEY(tenant_id,objective_id,proposal_id) REFERENCES public.evolve_agent_proposals(tenant_id,objective_id,id),
 FOREIGN KEY(tenant_id,objective_id,case_id,evidence_id) REFERENCES public.evolve_evidence(tenant_id,objective_id,case_id,id),
 UNIQUE(tenant_id,objective_id,assessment_id,created_by,idempotency_key),
 CHECK((proposal_id IS NULL AND proposal_version IS NULL AND step IS NULL) OR
  (front='tecnologia' AND proposal_id IS NOT NULL AND proposal_version IS NOT NULL AND proposal_version>=2 AND step IS NOT NULL AND step>=1))
);
CREATE INDEX prisma_radar_plan ON public.prisma_radar_improvements(tenant_id,objective_id,assessment_id,created_at,id);
ALTER TABLE public.prisma_radar_improvements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prisma_radar_improvements FORCE ROW LEVEL SECURITY;
CREATE POLICY prisma_improvements_read ON public.prisma_radar_improvements FOR SELECT USING(
 tenant_id=nullif(current_setting('app.tenant_id',true),'') AND objective_id=nullif(current_setting('app.objective_id',true),'')
 AND EXISTS (SELECT 1 FROM public.prisma_radar_assessments a WHERE a.tenant_id=prisma_radar_improvements.tenant_id
  AND a.objective_id=prisma_radar_improvements.objective_id AND a.id=prisma_radar_improvements.assessment_id
  AND a.case_id=prisma_radar_improvements.case_id)
);
CREATE POLICY prisma_improvements_insert ON public.prisma_radar_improvements FOR INSERT WITH CHECK(
 tenant_id=nullif(current_setting('app.tenant_id',true),'') AND objective_id=nullif(current_setting('app.objective_id',true),'')
 AND created_by=nullif(current_setting('app.actor_id',true),'')
 AND EXISTS (SELECT 1 FROM public.prisma_radar_assessments a WHERE a.tenant_id=prisma_radar_improvements.tenant_id
  AND a.objective_id=prisma_radar_improvements.objective_id AND a.id=prisma_radar_improvements.assessment_id
  AND a.case_id=prisma_radar_improvements.case_id)
);
