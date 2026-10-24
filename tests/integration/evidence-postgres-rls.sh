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
echo "PostgreSQL RLS two-tenant checks passed (ephemeral test database only)"
