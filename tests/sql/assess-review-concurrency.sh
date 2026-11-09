#!/usr/bin/env bash
set -euo pipefail
# Run only against the disposable PostgreSQL service in CI.
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
run_writer() {
  local suffix="$1"
  psql -X -v ON_ERROR_STOP=1 >"$tmp/$suffix.log" 2>&1 <<'SQL'
BEGIN;
SET LOCAL ROLE evolve_review_runtime;
SELECT set_config('app.tenant_id', 'tenant-concurrent', true);
SELECT set_config('app.actor_id', 'reviewer-concurrent', true);
INSERT INTO public.assess_review_decisions
(tenant_id, objective_id, reviewer_id, decision, rationale, recommendation_fingerprint, evidence_refs, idempotency_key)
VALUES ('tenant-concurrent', 'objective-concurrent', 'reviewer-concurrent', 'approved', 'Concurrent review', 'fingerprint', '["ev-concurrent"]', 'same-concurrent-key');
COMMIT;
SQL
}
run_writer a & pid_a=$!
run_writer b & pid_b=$!
status_a=0; wait "$pid_a" || status_a=$?
status_b=0; wait "$pid_b" || status_b=$?
if [[ "$status_a" -eq 0 && "$status_b" -eq 0 ]] || [[ "$status_a" -ne 0 && "$status_b" -ne 0 ]]; then
  cat "$tmp/a.log" "$tmp/b.log"
  echo "Expected exactly one concurrent insert to succeed" >&2
  exit 1
fi
if [[ "$status_a" -ne 0 ]]; then grep -q 'duplicate key value violates unique constraint' "$tmp/a.log"; fi
if [[ "$status_b" -ne 0 ]]; then grep -q 'duplicate key value violates unique constraint' "$tmp/b.log"; fi
count="$(psql -X -At -v ON_ERROR_STOP=1 -c "SELECT count(*) FROM public.assess_review_decisions WHERE tenant_id='tenant-concurrent' AND idempotency_key='same-concurrent-key'")"
if [[ "$count" != "1" ]]; then echo "Expected one committed decision, got $count" >&2; exit 1; fi
echo "Concurrent idempotency enforced: exactly one committed decision."
