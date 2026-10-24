#!/usr/bin/env bash
# Runs ONLY on a disposable evolve_test database in GitHub Actions.
set -euo pipefail
[[ "${PGDATABASE:-}" == "evolve_test" ]] || { echo "Refusing non-test database"; exit 1; }
export PGOPTIONS="-c search_path=public"
psql -v ON_ERROR_STOP=1 <<'SQL'
CREATE ROLE evolve_evidence_runtime LOGIN PASSWORD 'test_only_password' NOSUPERUSER NOBYPASSRLS;
CREATE TABLE public.assess_evidence (
 tenant_id text NOT NULL,
 assessment_id text NOT NULL,
 evidence_id text NOT NULL,
 payload jsonb NOT NULL,
 PRIMARY KEY (tenant_id, assessment_id, evidence_id)
);
ALTER TABLE public.assess_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assess_evidence FORCE ROW LEVEL SECURITY;
CREATE POLICY evidence_tenant ON public.assess_evidence
 USING (tenant_id = nullif(current_setting('app.tenant_id', true), ''))
 WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), ''));
GRANT USAGE ON SCHEMA public TO evolve_evidence_runtime;
GRANT SELECT, INSERT, UPDATE ON public.assess_evidence TO evolve_evidence_runtime;
SQL
export PGPASSWORD=test_only_password PGUSER=evolve_evidence_runtime
psql -v ON_ERROR_STOP=1 <<'SQL'
BEGIN;
SELECT set_config('app.tenant_id', 'tenant-A', true);
INSERT INTO public.assess_evidence VALUES ('tenant-A','assessment-1','ev-A','{"review":"pending"}');
DO $$
BEGIN
 IF EXISTS (SELECT 1 FROM public.assess_evidence WHERE tenant_id='tenant-B') THEN
  RAISE EXCEPTION 'cross-tenant read leaked';
 END IF;
END $$;
COMMIT;
BEGIN;
SELECT set_config('app.tenant_id', 'tenant-B', true);
DO $$
BEGIN
 IF EXISTS (SELECT 1 FROM public.assess_evidence WHERE tenant_id='tenant-A') THEN
  RAISE EXCEPTION 'cross-tenant read leaked';
 END IF;
END $$;
DO $$
BEGIN
 BEGIN
  INSERT INTO public.assess_evidence VALUES ('tenant-A','assessment-1','ev-forbidden','{}');
  RAISE EXCEPTION 'cross-tenant insert unexpectedly succeeded';
 EXCEPTION WHEN insufficient_privilege THEN
  NULL;
 END;
END $$;
COMMIT;
BEGIN;
SELECT set_config('app.tenant_id', 'tenant-A', true);
DO $$
BEGIN
 IF (SELECT count(*) FROM public.assess_evidence WHERE tenant_id='tenant-A') <> 1 THEN
  RAISE EXCEPTION 'own tenant row missing';
 END IF;
END $$;
COMMIT;
SQL
# Audit migration is applied by table owner, not the restricted runtime role.
export PGUSER=postgres PGPASSWORD=postgres
psql -v ON_ERROR_STOP=1 -f docs/assess/evidence-review-audit-migration.sql
psql -v ON_ERROR_STOP=1 <<'SQL'
GRANT INSERT, SELECT ON public.assess_evidence_review_audit TO evolve_evidence_runtime;
GRANT USAGE ON SEQUENCE public.assess_evidence_review_audit_audit_id_seq TO evolve_evidence_runtime;
SQL
export PGUSER=evolve_evidence_runtime PGPASSWORD=test_only_password
psql -v ON_ERROR_STOP=1 <<'SQL'
BEGIN;
SELECT set_config('app.tenant_id', 'tenant-A', true);
SELECT set_config('app.actor_id', 'reviewer-A', true);
UPDATE assess_evidence SET payload=jsonb_set(payload,'{review}','"accepted"'::jsonb)
 WHERE tenant_id='tenant-A' AND evidence_id='ev-A' AND payload->>'review'='pending';
DO $auditblock$
BEGIN
 IF (SELECT count(*) FROM assess_evidence_review_audit WHERE actor_id='reviewer-A') <> 1
 THEN RAISE EXCEPTION 'missing review audit'; END IF;
END $auditblock$;
COMMIT;
BEGIN;
SELECT set_config('app.tenant_id', 'tenant-B', true);
DO $auditblock$
BEGIN
 IF EXISTS (SELECT 1 FROM assess_evidence_review_audit) THEN
  RAISE EXCEPTION 'cross-tenant audit leaked';
 END IF;
END $auditblock$;
COMMIT;
SQL
# Verify the compare-and-set review predicate prevents a second review.
psql -v ON_ERROR_STOP=1 <<'SQL'
BEGIN;
SELECT set_config('app.tenant_id', 'tenant-A', true);
SELECT set_config('app.actor_id', 'reviewer-B', true);
DO $auditblock$
DECLARE changed integer;
BEGIN
 UPDATE assess_evidence SET payload=jsonb_set(payload,'{review}','"rejected"'::jsonb)
  WHERE tenant_id='tenant-A' AND evidence_id='ev-A' AND payload->>'review'='pending';
 GET DIAGNOSTICS changed = ROW_COUNT;
 IF changed <> 0 THEN RAISE EXCEPTION 'second review was not rejected'; END IF;
 IF (SELECT count(*) FROM assess_evidence_review_audit) <> 1 THEN
  RAISE EXCEPTION 'duplicate review audit';
 END IF;
END $auditblock$;
COMMIT;
SQL
# Competing reviews from independent PostgreSQL connections, with row-level lock.
export PGUSER=postgres PGPASSWORD=postgres
psql -v ON_ERROR_STOP=1 -c "INSERT INTO assess_evidence VALUES ('tenant-A','assessment-1','ev-race','{\"review\":\"pending\"}');"
export PGUSER=evolve_evidence_runtime PGPASSWORD=test_only_password
first=$(mktemp)
second=$(mktemp)
trap 'rm -f "$first" "$second"' EXIT
(
psql -v ON_ERROR_STOP=1 <<'SQL'
BEGIN;
SELECT set_config('app.tenant_id', 'tenant-A', true);
SELECT set_config('app.actor_id', 'reviewer-1', true);
UPDATE assess_evidence SET payload=jsonb_set(payload,'{review}','"accepted"'::jsonb)
 WHERE tenant_id='tenant-A' AND evidence_id='ev-race' AND payload->>'review'='pending';
SELECT pg_sleep(2);
COMMIT;
SQL
) > "$first" &
pid1=$!
sleep 0.3
(
psql -v ON_ERROR_STOP=1 <<'SQL'
BEGIN;
SELECT set_config('app.tenant_id', 'tenant-A', true);
SELECT set_config('app.actor_id', 'reviewer-2', true);
UPDATE assess_evidence SET payload=jsonb_set(payload,'{review}','"rejected"'::jsonb)
 WHERE tenant_id='tenant-A' AND evidence_id='ev-race' AND payload->>'review'='pending';
COMMIT;
SQL
) > "$second" &
pid2=$!
wait "$pid1"
wait "$pid2"
grep -q '^UPDATE 1

echo "PostgreSQL evidence audit trigger and tenant isolation passed"

echo "PostgreSQL RLS two-tenant checks passed (ephemeral test database only)"
 "$first"
grep -q '^UPDATE 0

echo "PostgreSQL evidence audit trigger and tenant isolation passed"

echo "PostgreSQL RLS two-tenant checks passed (ephemeral test database only)"
 "$second"
psql -v ON_ERROR_STOP=1 <<'SQL'
BEGIN;
SELECT set_config('app.tenant_id', 'tenant-A', true);
DO $racecheck$
BEGIN
 IF (SELECT count(*) FROM assess_evidence_review_audit WHERE evidence_id='ev-race') <> 1 THEN
  RAISE EXCEPTION 'concurrent review audit count mismatch';
 END IF;
 IF (SELECT payload->>'review' FROM assess_evidence WHERE evidence_id='ev-race') NOT IN ('accepted', 'rejected') THEN
  RAISE EXCEPTION 'unexpected review winner';
 END IF;
END $racecheck$;
COMMIT;
SQL
echo "Concurrent review: one winner and one audit record"

echo "Review compare-and-set prevents sequential conflicting decision"

echo "PostgreSQL evidence audit trigger and tenant isolation passed"

echo "PostgreSQL RLS two-tenant checks passed (ephemeral test database only)"
