-- Disposable PostgreSQL 16 only; never run on staging or production.
INSERT INTO public.evolve_cases (id,tenant_id,objective_id,title,phase,status,created_by) VALUES
 ('prisma-alpha','f1-tenant-a','f1-obj-a','Processo piloto A','assess','draft','f1-reviewer-a'),
 ('prisma-beta','f1-tenant-b','f1-obj-a','Processo piloto B','assess','draft','f1-reviewer-b');
GRANT SELECT ON public.evolve_cases, public.evolve_evidence TO evolve_review_runtime;
GRANT SELECT, INSERT ON public.prisma_radar_assessments TO evolve_review_runtime;
GRANT SELECT, INSERT ON public.prisma_radar_target_versions TO evolve_review_runtime;
GRANT SELECT, INSERT ON public.prisma_radar_reviews TO evolve_review_runtime;
GRANT INSERT ON public.evolve_audit TO evolve_review_runtime;
INSERT INTO public.f1_assess_memberships (auth0_subject,tenant_id,reviewer_id)
 VALUES ('auth0|evolve-a','f1-tenant-a','f1-reviewer-a') ON CONFLICT (auth0_subject,tenant_id) DO NOTHING;
UPDATE public.f1_assess_memberships SET can_review = true WHERE auth0_subject = 'auth0|evolve-a';
INSERT INTO public.f1_assess_objective_reviewers(tenant_id,objective_id,reviewer_id)
  VALUES('f1-tenant-a','f1-obj-a','prisma-independent-reviewer');
INSERT INTO public.evolve_cases (id,tenant_id,objective_id,title,phase,status,created_by)
  VALUES('prisma-alpha-other','f1-tenant-a','f1-obj-a','Processo A2','assess','draft','f1-reviewer-a');

GRANT SELECT, INSERT ON public.prisma_radar_criterion_evidence TO evolve_review_runtime;
INSERT INTO public.evolve_evidence(id,tenant_id,objective_id,case_id,source_ref,captured_at,created_by) VALUES
 ('prisma-e1','f1-tenant-a','f1-obj-a','prisma-alpha','f1-ev-1',now(),'f1-reviewer-a'),
 ('prisma-e2','f1-tenant-a','f1-obj-a','prisma-alpha-other','f1-ev-1',now(),'f1-reviewer-a');
