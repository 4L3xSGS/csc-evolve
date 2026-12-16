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

-- Two independent synthetic authors on a separate case for the browser calibration check.
INSERT INTO public.evolve_cases (id,tenant_id,objective_id,title,phase,status,created_by)
VALUES ('prisma-calibration','f1-tenant-a','f1-obj-a','Ensaio de concordância','assess','draft','f1-reviewer-a');
INSERT INTO public.evolve_evidence(id,tenant_id,objective_id,case_id,source_ref,captured_at,created_by)
VALUES ('prisma-cal-ev','f1-tenant-a','f1-obj-a','prisma-calibration','f1-ev-1',now(),'f1-reviewer-a');
INSERT INTO public.prisma_radar_assessments
 (id,tenant_id,objective_id,case_id,scope,period_start,period_end,model_version,calculation_version,
  created_by,idempotency_key,content_hash,observations)
SELECT gen_random_uuid(),'f1-tenant-a','f1-obj-a','prisma-calibration','Calibração de ensaio',
 '2026-11-01'::date,'2026-11-30'::date,'0.3','1.0-draft',author,gen_random_uuid(),'fixture-only',
 jsonb_build_array(jsonb_build_object('id','P01','status','scored','score',score,
    'evidenceIds',jsonb_build_array('f1-ev-1'),'rationale','Conferido para teste'),
    jsonb_build_object('id','P02','status',state,'score',NULL,'rationale','Ensaio de aplicabilidade'))
 FROM (VALUES ('f1-reviewer-a',0,'ne'), ('prisma-independent-reviewer',2,'na')) AS input(author,score,state);
INSERT INTO public.prisma_radar_criterion_evidence
 (tenant_id,objective_id,case_id,assessment_id,criterion_id,evidence_id,evidence_ref)
 SELECT tenant_id,objective_id,case_id,id,'P01','prisma-cal-ev','f1-ev-1' FROM public.prisma_radar_assessments
 WHERE case_id='prisma-calibration';
