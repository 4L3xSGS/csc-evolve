-- Run only in ephemeral PostgreSQL CI database as superuser/migration owner.
\set ON_ERROR_STOP on
CREATE ROLE evolve_review_runtime LOGIN NOBYPASSRLS;
GRANT USAGE ON SCHEMA public TO evolve_review_runtime;
GRANT SELECT, INSERT ON public.assess_review_decisions, public.assess_review_audit TO evolve_review_runtime;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO evolve_review_runtime;

-- Transaction-local tenant + actor context; inserts and audit receipt.
BEGIN;
SET LOCAL ROLE evolve_review_runtime;
SELECT set_config('app.tenant_id', 'tenant-a', true);
SELECT set_config('app.actor_id', 'reviewer-a', true);
INSERT INTO public.assess_review_decisions
(tenant_id, objective_id, reviewer_id, decision, rationale, recommendation_fingerprint, evidence_refs, idempotency_key)
VALUES ('tenant-a','obj-a','reviewer-a','approved','Reviewed','fingerprint-a','["ev-a"]','key-original');
INSERT INTO public.assess_review_audit (tenant_id,review_id,reviewer_id,event_type)
SELECT 'tenant-a', id, 'reviewer-a', 'assess_review_approved'
FROM public.assess_review_decisions WHERE objective_id='obj-a';
DO $$ BEGIN
 IF (SELECT count(*) FROM public.assess_review_decisions) <> 1 THEN RAISE EXCEPTION 'review not visible'; END IF;
 IF (SELECT count(*) FROM public.assess_review_audit) <> 1 THEN RAISE EXCEPTION 'audit not visible'; END IF;
END $$;
COMMIT;

-- Tenant B cannot see tenant A data and cannot insert into tenant A.
BEGIN;
SET LOCAL ROLE evolve_review_runtime;
SELECT set_config('app.tenant_id', 'tenant-b', true);
SELECT set_config('app.actor_id', 'reviewer-b', true);
DO $$ BEGIN
 IF (SELECT count(*) FROM public.assess_review_decisions) <> 0 THEN RAISE EXCEPTION 'cross-tenant decision leak'; END IF;
 IF (SELECT count(*) FROM public.assess_review_audit) <> 0 THEN RAISE EXCEPTION 'cross-tenant audit leak'; END IF;
 BEGIN
  INSERT INTO public.assess_review_decisions
  (tenant_id, objective_id, reviewer_id, decision, rationale, recommendation_fingerprint, evidence_refs, idempotency_key)
  VALUES ('tenant-a','spoof','reviewer-b','approved','Spoof','fingerprint','["ev"]','key-spoof');
  RAISE EXCEPTION 'cross-tenant insert unexpectedly succeeded';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
END $$;
COMMIT;

-- Actor spoof must be blocked by WITH CHECK.
BEGIN;
SET LOCAL ROLE evolve_review_runtime;
SELECT set_config('app.tenant_id', 'tenant-a', true);
SELECT set_config('app.actor_id', 'reviewer-b', true);
DO $$ BEGIN
 BEGIN
  INSERT INTO public.assess_review_decisions
  (tenant_id, objective_id, reviewer_id, decision, rationale, recommendation_fingerprint, evidence_refs, idempotency_key)
  VALUES ('tenant-a','spoof-actor','reviewer-a','approved','Spoof','fingerprint','["ev"]','key-spoof-actor');
  RAISE EXCEPTION 'actor spoof unexpectedly succeeded';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
END $$;
COMMIT;

-- Failed audit insert must roll back its decision insert.
BEGIN;
SET LOCAL ROLE evolve_review_runtime;
SELECT set_config('app.tenant_id', 'tenant-a', true);
SELECT set_config('app.actor_id', 'reviewer-a', true);
DO $$ DECLARE review_id bigint;
BEGIN
 BEGIN
  INSERT INTO public.assess_review_decisions
  (tenant_id, objective_id, reviewer_id, decision, rationale, recommendation_fingerprint, evidence_refs, idempotency_key)
  VALUES ('tenant-a','rollback-case','reviewer-a','rejected','No','fingerprint','["ev"]','key-rollback')
  RETURNING id INTO review_id;
  INSERT INTO public.assess_review_audit(tenant_id,review_id,reviewer_id,event_type)
  VALUES ('tenant-a',review_id,'reviewer-a','invalid_event');
  RAISE EXCEPTION 'invalid audit unexpectedly succeeded';
 EXCEPTION WHEN check_violation THEN NULL;
 END;
 IF EXISTS(SELECT 1 FROM public.assess_review_decisions WHERE objective_id='rollback-case') THEN
  RAISE EXCEPTION 'decision was not rolled back with audit';
 END IF;
END $$;
COMMIT;

-- Missing tenant context must not grant visibility.
BEGIN;
SET LOCAL ROLE evolve_review_runtime;
SELECT set_config('app.tenant_id', '', true);
SELECT set_config('app.actor_id', '', true);
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM public.assess_review_decisions) THEN RAISE EXCEPTION 'missing context leaked data'; END IF;
END $$;
COMMIT;

-- Repeated request key must be rejected for the same tenant, without an extra audit.
BEGIN;
SET LOCAL ROLE evolve_review_runtime;
SELECT set_config('app.tenant_id', 'tenant-a', true);
SELECT set_config('app.actor_id', 'reviewer-a', true);
DO $$ BEGIN
 BEGIN
  INSERT INTO public.assess_review_decisions
  (tenant_id, objective_id, reviewer_id, decision, rationale, recommendation_fingerprint, evidence_refs, idempotency_key)
  VALUES ('tenant-a','obj-duplicate','reviewer-a','approved','Duplicate','fingerprint','["ev-a"]','key-original');
  RAISE EXCEPTION 'duplicate idempotency key unexpectedly accepted';
 EXCEPTION WHEN unique_violation THEN NULL;
 END;
 IF (SELECT count(*) FROM public.assess_review_decisions WHERE idempotency_key='key-original') <> 1 THEN
  RAISE EXCEPTION 'duplicate key created multiple decisions';
 END IF;
END $$;
COMMIT;
