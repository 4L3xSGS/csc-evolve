#!/usr/bin/env bash
set -euo pipefail

# Only the disposable GitHub Actions database is permitted.
if [[ "${PGDATABASE:-}" != "evolve_test" || "${PGHOST:-}" != "localhost" ]]; then
  echo "Refusing recovery test outside disposable local CI database" >&2
  exit 1
fi

export PGUSER=postgres PGPASSWORD=postgres
backup_file=$(mktemp)
trap 'rm -f "$backup_file"' EXIT

# Restore to a separate disposable database; never overwrite the source.
pg_dump --format=custom --no-owner --no-acl --file="$backup_file" evolve_test
psql -v ON_ERROR_STOP=1 -d postgres -c 'CREATE DATABASE evolve_restore_test'
pg_restore --no-owner --no-acl --exit-on-error -d evolve_restore_test "$backup_file"

source_evidence=$(psql -At -d evolve_test -c 'SELECT count(*) FROM public.assess_evidence')
restored_evidence=$(psql -At -d evolve_restore_test -c 'SELECT count(*) FROM public.assess_evidence')
source_audit=$(psql -At -d evolve_test -c 'SELECT count(*) FROM public.assess_evidence_review_audit')
restored_audit=$(psql -At -d evolve_restore_test -c 'SELECT count(*) FROM public.assess_evidence_review_audit')
source_creation=$(psql -At -d evolve_test -c 'SELECT count(*) FROM public.assess_evidence_creation_audit')
restored_creation=$(psql -At -d evolve_restore_test -c 'SELECT count(*) FROM public.assess_evidence_creation_audit')
[[ "$source_evidence" == "$restored_evidence" ]]
[[ "$source_audit" == "$restored_audit" ]]
[[ "$source_creation" == "$restored_creation" ]]

# Compare complete row content, not only row counts, across all three tables.
for table in assess_evidence assess_evidence_review_audit assess_evidence_creation_audit; do
  source_digest=$(psql -At -d evolve_test -c "SELECT md5(coalesce(string_agg(row_to_json(t)::text, ',' ORDER BY row_to_json(t)::text), '')) FROM public.$table AS t")
  restored_digest=$(psql -At -d evolve_restore_test -c "SELECT md5(coalesce(string_agg(row_to_json(t)::text, ',' ORDER BY row_to_json(t)::text), '')) FROM public.$table AS t")
  [[ "$source_digest" == "$restored_digest" ]] || { echo "Restored $table content mismatch" >&2; exit 1; }
done

# Verify RLS remains enabled and forced on both restored tables.
psql -At -d evolve_restore_test -v ON_ERROR_STOP=1 <<'SQL' | grep -qx '3'
SELECT count(*) FROM pg_class
WHERE oid IN ('public.assess_evidence'::regclass, 'public.assess_evidence_review_audit'::regclass, 'public.assess_evidence_creation_audit'::regclass)
  AND relrowsecurity AND relforcerowsecurity;
SQL


# A logical dump omits cluster-global roles and --no-acl omits grants.
# Reapply only the disposable test runtime grants before exercising RLS.
psql -v ON_ERROR_STOP=1 -d evolve_restore_test <<'SQL'
GRANT USAGE ON SCHEMA public TO evolve_evidence_runtime;
GRANT SELECT, INSERT, UPDATE ON public.assess_evidence TO evolve_evidence_runtime;
GRANT SELECT, INSERT ON public.assess_evidence_review_audit TO evolve_evidence_runtime;
GRANT SELECT, INSERT ON public.assess_evidence_creation_audit TO evolve_evidence_runtime;
GRANT USAGE ON SEQUENCE public.assess_evidence_creation_audit_audit_id_seq TO evolve_evidence_runtime;
GRANT USAGE ON SEQUENCE public.assess_evidence_review_audit_audit_id_seq TO evolve_evidence_runtime;
SQL

export PGUSER=evolve_evidence_runtime PGPASSWORD=test_only_password
# An unset tenant must see no records after restore.
unscoped=$(psql -At -d evolve_restore_test -c 'SELECT count(*) FROM public.assess_evidence')
[[ "$unscoped" == "0" ]]

# A tenant can see its own evidence and audit but not another tenant's.
tenant_a=$(psql -At -d evolve_restore_test -c "BEGIN; SELECT set_config('app.tenant_id', 'tenant-A', true); SELECT count(*) FROM public.assess_evidence; COMMIT;" | grep -E '^[0-9]+$' | tail -1)
tenant_b=$(psql -At -d evolve_restore_test -c "BEGIN; SELECT set_config('app.tenant_id', 'tenant-B', true); SELECT count(*) FROM public.assess_evidence; COMMIT;" | grep -E '^[0-9]+$' | tail -1)
[[ "$tenant_a" -gt 0 ]]
[[ "$tenant_b" == "0" ]]
audit_b=$(psql -At -d evolve_restore_test -c "BEGIN; SELECT set_config('app.tenant_id', 'tenant-B', true); SELECT count(*) FROM public.assess_evidence_review_audit; COMMIT;" | grep -E '^[0-9]+$' | tail -1)
[[ "$audit_b" == "0" ]]

creation_audit_b=$(psql -At -d evolve_restore_test -c "BEGIN; SELECT set_config('app.tenant_id', 'tenant-B', true); SELECT count(*) FROM public.assess_evidence_creation_audit; COMMIT;" | grep -E '^[0-9]+$' | tail -1)
[[ "$creation_audit_b" == "0" ]]

# Exercise restored triggers using a fresh pending evidence and a verified test actor.
psql -v ON_ERROR_STOP=1 -d evolve_restore_test <<'SQL'
BEGIN;
SELECT set_config('app.tenant_id', 'tenant-A', true);
SELECT set_config('app.actor_id', 'restore-creator', true);
INSERT INTO public.assess_evidence(tenant_id, assessment_id, evidence_id, payload)
VALUES ('tenant-A', 'assessment-restore', 'ev-restore-probe', '{"review":"pending"}'::jsonb);
DO $probe$
BEGIN
 IF (SELECT count(*) FROM public.assess_evidence_creation_audit
     WHERE evidence_id='ev-restore-probe' AND actor_id='restore-creator') <> 1 THEN
   RAISE EXCEPTION 'restored creation audit trigger failed';
 END IF;
END $probe$;
COMMIT;
BEGIN;
SELECT set_config('app.tenant_id', 'tenant-A', true);
SELECT set_config('app.actor_id', 'restore-reviewer', true);
UPDATE public.assess_evidence
SET payload=jsonb_set(payload, '{review}', '"accepted"'::jsonb)
WHERE tenant_id='tenant-A' AND assessment_id='assessment-restore'
  AND evidence_id='ev-restore-probe' AND payload->>'review'='pending';
DO $reviewprobe$
BEGIN
 IF (SELECT count(*) FROM public.assess_evidence_review_audit
     WHERE evidence_id='ev-restore-probe' AND actor_id='restore-reviewer'
       AND old_review='pending' AND new_review='accepted') <> 1 THEN
   RAISE EXCEPTION 'restored review audit trigger failed';
 END IF;
END $reviewprobe$;
COMMIT;
SQL

# Runtime role must not modify append-only audit tables.
if psql -v ON_ERROR_STOP=1 -d evolve_restore_test -c "UPDATE public.assess_evidence_review_audit SET actor_id='tampered' WHERE true" >/dev/null 2>&1; then
  echo "Restored review audit is mutable by runtime role" >&2
  exit 1
fi
if psql -v ON_ERROR_STOP=1 -d evolve_restore_test -c "UPDATE public.assess_evidence_creation_audit SET actor_id='tampered' WHERE true" >/dev/null 2>&1; then
  echo "Restored creation audit is mutable by runtime role" >&2
  exit 1
fi

echo "Disposable PostgreSQL backup/restore, tenant isolation and audit immutability verified"
