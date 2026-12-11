-- Only for isolated tests. Never configure auth/roles for real environments from this fixture.
GRANT SELECT ON public.evolve_evidence, public.evolve_agent_proposals,
 public.evolve_agent_quality_reports,public.evolve_agent_automation_architectures TO evolve_review_runtime;
GRANT SELECT,INSERT ON public.prisma_radar_improvements TO evolve_review_runtime;
INSERT INTO public.f1_assess_objective_reviewers(tenant_id,objective_id,reviewer_id) VALUES
 ('f1-tenant-a','nextdrop-process-designer-demo','prisma-independent-reviewer'),
 ('f1-tenant-b','nextdrop-process-designer-demo','f1-reviewer-b');
INSERT INTO public.evolve_cases (id,tenant_id,objective_id,title,phase,status,created_by)
 VALUES ('prisma-nextdrop-a','f1-tenant-a','nextdrop-process-designer-demo','Piloto NextDrop para PRISMA','assess','draft','f1-reviewer-a'),
 ('prisma-nextdrop-a-other','f1-tenant-a','nextdrop-process-designer-demo','Caso interno diferente','assess','draft','f1-reviewer-a');
INSERT INTO public.evolve_evidence (id,tenant_id,objective_id,case_id,source_ref,captured_at,created_by) VALUES
 ('nd-prisma-sla','f1-tenant-a','nextdrop-process-designer-demo','prisma-nextdrop-a','nextdrop-demo-sla',now(),'f1-reviewer-a'),
 ('nd-prisma-piloto','f1-tenant-a','nextdrop-process-designer-demo','prisma-nextdrop-a','nextdrop-demo-piloto',now(),'f1-reviewer-a'),
 ('nd-prisma-capacidade','f1-tenant-a','nextdrop-process-designer-demo','prisma-nextdrop-a','nextdrop-demo-capacidade',now(),'f1-reviewer-a');
