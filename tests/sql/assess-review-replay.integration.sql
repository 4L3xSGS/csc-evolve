-- Real PostgreSQL replay semantics; disposable CI database only.
\set ON_ERROR_STOP on
BEGIN;
SET LOCAL ROLE evolve_review_runtime;
SELECT set_config('app.tenant_id','tenant-replay',true);
SELECT set_config('app.actor_id','reviewer-replay',true);
INSERT INTO public.assess_review_decisions
 (tenant_id,objective_id,reviewer_id,decision,rationale,recommendation_fingerprint,evidence_refs,idempotency_key)
 VALUES ('tenant-replay','obj-replay','reviewer-replay','approved','Reviewed','fingerprint-replay','["ev-1"]','replay-key')
 ON CONFLICT (tenant_id,idempotency_key) DO NOTHING;
-- Separate SQL commands: the audit RLS policy queries the parent review row.
-- A data-modifying CTE in the same statement is not visible to that policy snapshot.
INSERT INTO public.assess_review_audit(tenant_id,review_id,reviewer_id,event_type)
SELECT 'tenant-replay',id,'reviewer-replay','assess_review_approved'
 FROM public.assess_review_decisions WHERE tenant_id='tenant-replay' AND idempotency_key='replay-key';
DO $$ DECLARE original bigint; audit bigint; duplicate_count int;
BEGIN
 SELECT id INTO original FROM public.assess_review_decisions WHERE idempotency_key='replay-key';
 SELECT id INTO audit FROM public.assess_review_audit WHERE review_id=original;
 IF original IS NULL OR audit IS NULL THEN RAISE EXCEPTION 'original receipts missing'; END IF;
 WITH inserted AS (
  INSERT INTO public.assess_review_decisions
  (tenant_id,objective_id,reviewer_id,decision,rationale,recommendation_fingerprint,evidence_refs,idempotency_key)
  VALUES ('tenant-replay','obj-replay','reviewer-replay','approved','Reviewed','fingerprint-replay','["ev-1"]','replay-key')
  ON CONFLICT (tenant_id,idempotency_key) DO NOTHING RETURNING id
 )
 SELECT count(*) INTO duplicate_count FROM inserted;
 IF duplicate_count <> 0 THEN RAISE EXCEPTION 'duplicate decision created'; END IF;
 IF NOT EXISTS (
  SELECT 1 FROM public.assess_review_decisions d
  JOIN public.assess_review_audit a ON a.review_id=d.id AND a.tenant_id=d.tenant_id
  WHERE d.id=original AND a.id=audit AND d.tenant_id='tenant-replay'
  AND d.reviewer_id='reviewer-replay' AND d.objective_id='obj-replay'
  AND d.decision='approved' AND d.rationale='Reviewed'
  AND d.recommendation_fingerprint='fingerprint-replay'
  AND d.evidence_refs='["ev-1"]'::jsonb
 ) THEN RAISE EXCEPTION 'identical replay cannot recover original receipts'; END IF;
 IF EXISTS (
  SELECT 1 FROM public.assess_review_decisions d
  WHERE d.id=original AND d.rationale='Changed rationale'
 ) THEN RAISE EXCEPTION 'divergent replay incorrectly accepted'; END IF;
 IF (SELECT count(*) FROM public.assess_review_audit WHERE review_id=original) <> 1
 THEN RAISE EXCEPTION 'replay duplicated audit'; END IF;
END $$;
COMMIT;

-- A different reviewer in the same tenant cannot retrieve original receipts through
-- the adapter's reviewer-bound query (tenant RLS alone does not enforce this).
BEGIN;
SET LOCAL ROLE evolve_review_runtime;
SELECT set_config('app.tenant_id','tenant-replay',true);
SELECT set_config('app.actor_id','reviewer-other',true);
DO $$ BEGIN
 IF EXISTS (
  SELECT 1 FROM public.assess_review_decisions d
  LEFT JOIN public.assess_review_audit a ON a.review_id=d.id AND a.tenant_id=d.tenant_id
  WHERE d.tenant_id='tenant-replay' AND d.idempotency_key='replay-key'
    AND d.reviewer_id='reviewer-other'
 ) THEN RAISE EXCEPTION 'reviewer mismatch returned receipt'; END IF;
END $$;
COMMIT;
