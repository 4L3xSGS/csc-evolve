-- EVOLVE ASSESS review proposal, aligned to F1 app.tenant_id/app.actor_id conventions.
-- NOT applied automatically. Review with F1 migrations and runtime grants first.
-- Must run as schema owner; application runtime MUST be non-owner NOBYPASSRLS.
CREATE TABLE IF NOT EXISTS public.assess_review_decisions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id text NOT NULL,
  objective_id text NOT NULL,
  idempotency_key text NOT NULL CHECK (length(btrim(idempotency_key)) BETWEEN 1 AND 128),
  CONSTRAINT assess_review_idempotency_unique UNIQUE (tenant_id, idempotency_key),
  reviewer_id text NOT NULL,
  decision text NOT NULL CHECK (decision IN ('approved', 'rejected')),
  rationale text NOT NULL CHECK (length(btrim(rationale)) BETWEEN 1 AND 1000),
  recommendation_fingerprint text NOT NULL,
  evidence_refs jsonb NOT NULL CHECK (jsonb_typeof(evidence_refs) = 'array' AND jsonb_array_length(evidence_refs) BETWEEN 1 AND 50),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE public.assess_review_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assess_review_decisions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS assess_review_decisions_tenant_select ON public.assess_review_decisions;
CREATE POLICY assess_review_decisions_tenant_select ON public.assess_review_decisions
  FOR SELECT USING (tenant_id = nullif(current_setting('app.tenant_id', true), ''));
DROP POLICY IF EXISTS assess_review_decisions_tenant_insert ON public.assess_review_decisions;
CREATE POLICY assess_review_decisions_tenant_insert ON public.assess_review_decisions
  FOR INSERT WITH CHECK (
    tenant_id = nullif(current_setting('app.tenant_id', true), '')
    AND reviewer_id = nullif(current_setting('app.actor_id', true), '')
  );

CREATE TABLE IF NOT EXISTS public.assess_review_audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id text NOT NULL,
  review_id bigint NOT NULL REFERENCES public.assess_review_decisions(id),
  reviewer_id text NOT NULL,
  event_type text NOT NULL CHECK (event_type IN ('assess_review_approved', 'assess_review_rejected')),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE public.assess_review_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assess_review_audit FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS assess_review_audit_tenant_select ON public.assess_review_audit;
CREATE POLICY assess_review_audit_tenant_select ON public.assess_review_audit
  FOR SELECT USING (tenant_id = nullif(current_setting('app.tenant_id', true), ''));
DROP POLICY IF EXISTS assess_review_audit_tenant_insert ON public.assess_review_audit;
CREATE POLICY assess_review_audit_tenant_insert ON public.assess_review_audit
  FOR INSERT WITH CHECK (
    tenant_id = nullif(current_setting('app.tenant_id', true), '')
    AND reviewer_id = nullif(current_setting('app.actor_id', true), '')
    AND EXISTS (
      SELECT 1 FROM public.assess_review_decisions d
      WHERE d.id = review_id AND d.tenant_id = assess_review_audit.tenant_id
        AND d.reviewer_id = assess_review_audit.reviewer_id
    )
  );
-- Runtime grants: SELECT/INSERT only; no UPDATE/DELETE/TRUNCATE.
-- USAGE on identity sequences; no BYPASSRLS. Validate privileges and rollback.
-- Required future gates: application-level idempotency handling, objective authorization, fingerprint verification,
-- evidence ownership, migration upgrade path, transaction/rollback and concurrency tests.
