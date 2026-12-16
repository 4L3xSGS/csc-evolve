-- Disposable PostgreSQL 16 F3-F6 integration fixture; never run against production.
GRANT SELECT ON public.evolve_active_measurements TO evolve_review_runtime;
GRANT SELECT, INSERT ON evolve_cases, evolve_evidence, evolve_actions,
 evolve_audit, evolve_metrics, evolve_observations, evolve_optimizations TO evolve_review_runtime;
-- Human review uses optimistic UPDATE; scope remains enforced by FORCE RLS.
GRANT UPDATE (status,version,updated_at) ON evolve_cases TO evolve_review_runtime;
GRANT UPDATE (decision,version) ON evolve_optimizations TO evolve_review_runtime;
GRANT USAGE, SELECT ON SEQUENCE evolve_audit_id_seq TO evolve_review_runtime;
INSERT INTO f1_assess_memberships(auth0_subject,tenant_id,reviewer_id,active,can_review)
VALUES ('auth0|evolve-a','f1-tenant-a','f1-reviewer-a',true,true)
ON CONFLICT (auth0_subject,tenant_id) DO UPDATE SET active=true,can_review=true;
INSERT INTO evolve_cases(id,tenant_id,objective_id,title,phase,status,created_by)
VALUES ('evolve-approved-a','f1-tenant-a','f1-obj-a','Approved ASSESS','assess','approved','f1-reviewer-a'),
 ('evolve-draft-a','f1-tenant-a','f1-obj-a','Draft ASSESS','assess','draft','f1-reviewer-a'),
 ('evolve-approved-b','f1-tenant-b','f1-obj-a','Other tenant','assess','approved','f1-reviewer-b');
INSERT INTO evolve_metrics(id,tenant_id,objective_id,case_id,name,unit,baseline,target,direction,created_by)
VALUES ('evolve-sla-a','f1-tenant-a','f1-obj-a','evolve-approved-a','SLA','percent',86,95,'increase','f1-reviewer-a');
INSERT INTO evolve_observations(id,tenant_id,objective_id,metric_id,value,source_ref,measured_at,created_by)
VALUES ('evolve-sla-obs-a','f1-tenant-a','f1-obj-a','evolve-sla-a',86,'evidence-sla',now(),'f1-reviewer-a');
INSERT INTO evolve_optimizations(id,tenant_id,objective_id,case_id,rationale,created_by)
VALUES ('evolve-opt-a','f1-tenant-a','f1-obj-a','evolve-approved-a','Evidence-based next iteration','f1-reviewer-a');

-- Approved source for F5 observations in disposable integration database.
INSERT INTO f1_assess_objective_evidence(tenant_id,objective_id,evidence_ref,active)
VALUES ('f1-tenant-a','f1-obj-a','evolve-observation-source',true);
