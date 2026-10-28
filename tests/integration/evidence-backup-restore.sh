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
[[ "$source_evidence" == "$restored_evidence" ]]
[[ "$source_audit" == "$restored_audit" ]]

# Verify RLS remains enabled and forced on both restored tables.
psql -At -d evolve_restore_test -v ON_ERROR_STOP=1 <<'SQL' | grep -qx '2'
SELECT count(*) FROM pg_class
WHERE oid IN ('public.assess_evidence'::regclass, 'public.assess_evidence_review_audit'::regclass)
  AND relrowsecurity AND relforcerowsecurity;
SQL

echo "Disposable PostgreSQL backup/restore counts and RLS verified"
