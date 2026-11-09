-- Proposed F1 ASSESS authorization schema. Apply only after F1 schema review.
-- Runtime must use a non-owner NOBYPASSRLS role. Do not deploy automatically.
CREATE TABLE IF NOT EXISTS public.f1_assess_memberships (
  auth0_subject text NOT NULL, tenant_id text NOT NULL, reviewer_id text NOT NULL,
  active boolean NOT NULL DEFAULT true, can_review boolean NOT NULL DEFAULT false,
  PRIMARY KEY (auth0_subject, tenant_id)
);
CREATE TABLE IF NOT EXISTS public.f1_assess_objective_reviewers (
  tenant_id text NOT NULL, objective_id text NOT NULL, reviewer_id text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  PRIMARY KEY (tenant_id, objective_id, reviewer_id)
);
CREATE TABLE IF NOT EXISTS public.f1_assess_objective_evidence (
  tenant_id text NOT NULL, objective_id text NOT NULL, evidence_ref text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  PRIMARY KEY (tenant_id, objective_id, evidence_ref)
);
ALTER TABLE public.f1_assess_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.f1_assess_memberships FORCE ROW LEVEL SECURITY;
ALTER TABLE public.f1_assess_objective_reviewers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.f1_assess_objective_reviewers FORCE ROW LEVEL SECURITY;
ALTER TABLE public.f1_assess_objective_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.f1_assess_objective_evidence FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS f1_assess_memberships_read ON public.f1_assess_memberships;
CREATE POLICY f1_assess_memberships_read ON public.f1_assess_memberships FOR SELECT
 USING (auth0_subject = nullif(current_setting('app.actor_id', true), '')
        AND nullif(current_setting('app.tenant_id', true), '') = 'identity-lookup');
DROP POLICY IF EXISTS f1_assess_objectives_read ON public.f1_assess_objective_reviewers;
CREATE POLICY f1_assess_objectives_read ON public.f1_assess_objective_reviewers FOR SELECT
 USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')
        AND reviewer_id = nullif(current_setting('app.actor_id', true), ''));
DROP POLICY IF EXISTS f1_assess_evidence_read ON public.f1_assess_objective_evidence;
CREATE POLICY f1_assess_evidence_read ON public.f1_assess_objective_evidence FOR SELECT
 USING (tenant_id = nullif(current_setting('app.tenant_id', true), ''));
-- Explicit SELECT grants only, subject to F1 provisioning and privilege review.
