-- F1 canonical evidence table migration (schema owner only).
-- Apply before evidence-review-audit-migration.sql.
-- The review audit migration is the single source of review transition auditing.
-- Creation-event audit is a separate future gate and is not claimed here.
CREATE TABLE IF NOT EXISTS public.assess_evidence (
 tenant_id text NOT NULL,
 assessment_id text NOT NULL,
 evidence_id text NOT NULL,
 payload jsonb NOT NULL,
 PRIMARY KEY (tenant_id, assessment_id, evidence_id),
 CHECK (length(tenant_id) > 0 AND length(assessment_id) > 0 AND length(evidence_id) > 0)
);
ALTER TABLE public.assess_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assess_evidence FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS assess_evidence_tenant ON public.assess_evidence;
CREATE POLICY assess_evidence_tenant ON public.assess_evidence
 USING (tenant_id = nullif(current_setting('app.tenant_id', true), ''))
 WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), ''));
-- Transaction-local tenant context must come from a verified server-side identity.
-- The application runtime role must be a non-owner without BYPASSRLS.
-- Do not run on production without reviewed grants and a rollback plan.
