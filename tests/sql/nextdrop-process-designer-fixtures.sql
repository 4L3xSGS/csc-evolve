-- Synthetic-only disposable test DB, after the F1/F3–F6 and A3 fixtures. Never run in production.
INSERT INTO f1_assess_objective_reviewers (tenant_id,objective_id,reviewer_id,active)
VALUES ('f1-tenant-a','nextdrop-process-designer-demo','f1-reviewer-a',true);
INSERT INTO f1_assess_objective_evidence (tenant_id,objective_id,evidence_ref,active)
VALUES
('f1-tenant-a','nextdrop-process-designer-demo','nextdrop-demo-sla',true),
('f1-tenant-a','nextdrop-process-designer-demo','nextdrop-demo-capacidade',true),
('f1-tenant-a','nextdrop-process-designer-demo','nextdrop-demo-piloto',true);
