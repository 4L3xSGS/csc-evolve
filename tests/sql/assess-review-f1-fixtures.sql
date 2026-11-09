-- Seed fixture for disposable PostgreSQL integration only; never apply in production.
INSERT INTO f1_assess_memberships(auth0_subject, tenant_id, reviewer_id, active, can_review) VALUES
('auth0|reviewer-f1','f1-tenant-a','f1-reviewer-a',true,true),
('auth0|disabled','f1-tenant-a','f1-disabled',false,true),
('auth0|ambiguous','f1-tenant-a','f1-reviewer-a',true,true),
('auth0|ambiguous','f1-tenant-b','f1-reviewer-b',true,true);
INSERT INTO f1_assess_objective_reviewers(tenant_id,objective_id,reviewer_id,active) VALUES
('f1-tenant-a','f1-obj-a','f1-reviewer-a',true),
('f1-tenant-a','f1-obj-a','f1-reviewer-other',false),
('f1-tenant-b','f1-obj-a','f1-reviewer-b',true);
INSERT INTO f1_assess_objective_evidence(tenant_id,objective_id,evidence_ref,active) VALUES
('f1-tenant-a','f1-obj-a','f1-ev-1',true),
('f1-tenant-a','f1-obj-a','f1-ev-2',true),
('f1-tenant-a','f1-obj-a','f1-ev-other',false),
('f1-tenant-b','f1-obj-a','f1-ev-b',true);
GRANT SELECT ON f1_assess_memberships, f1_assess_objective_reviewers,
 f1_assess_objective_evidence TO evolve_review_runtime;
