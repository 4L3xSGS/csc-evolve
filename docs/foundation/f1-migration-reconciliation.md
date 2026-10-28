# F1 — Migration reconciliation blocker (review required)

**Status: blocking merge of PR #75 until reconciled and tested.**

Two SQL migration proposals currently define overlapping audit models:

1. `docs/assess/postgres-evidence-migration.sql` defines `assess_evidence` and `assess_evidence_audit` with an AFTER INSERT/UPDATE SECURITY DEFINER trigger.
2. `docs/assess/evidence-review-audit-migration.sql` defines `assess_evidence_review_audit` with an AFTER UPDATE SECURITY INVOKER trigger, a tenant-scoped INSERT policy and a separate review-only audit record.

The CI PostgreSQL test creates a simplified evidence table and applies only the second migration. Consequently it does **not** demonstrate that the full migration sequence works with the real runtime role.

## Required resolution before merge

- Select the canonical audit schema and migration order; explicitly define whether creation events and review events are stored together or separately.
- Verify that FORCE ROW LEVEL SECURITY is compatible with the chosen trigger execution context and runtime grants. SECURITY DEFINER does not, by itself, prove the audit INSERT will pass RLS.
- Ensure audit triggers cannot be bypassed by the application role and that the role cannot UPDATE, DELETE or TRUNCATE audit rows.
- Exercise migrations from an empty disposable database, then run evidence insert/review, cross-tenant denial, concurrent review, backup and restore against that exact schema.
- Verify idempotency, rollback plan and migration ownership; do not run proposals on production before approval.
- Preserve a verified actor and tenant per transaction; database session settings are not independent proof of authentication.

## Acceptance evidence

Record exact SQL files, migration hashes, CI run, runtime role grants, tested PostgreSQL version, reviewer and exceptions. The PR stays draft until these are reconciled and CI on the final HEAD is green.
