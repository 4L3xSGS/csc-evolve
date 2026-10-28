# F1 — Staging recovery and observability runbook

**Status:** procedure proposed, not executed or approved. For disposable staging only. Never use these instructions against production without a separate authorized change.

## Ownership and boundaries
- Application owner: approve the staging window and evidence access.
- Database operator: run backup and restore using approved infrastructure, with separate credentials.
- Security reviewer: verify runtime role is non-owner, NOBYPASSRLS and cannot UPDATE/DELETE audit.
- QA reviewer: record test evidence and acceptance exceptions.

## Preconditions
1. Confirm the target database is disposable staging, with no real customer data.
2. Record database version, schema migration revision, target host and organization isolation test identities.
3. Check encrypted secret handling; never place connection strings, tokens or dumps in CI logs.
4. Capture a baseline count of evidence and audit records, by organization, under authorized read-only access.

## Backup and recovery exercise
1. Take a logically consistent backup using the approved staging operator and secured storage.
2. Restore into a **separate disposable database**; never overwrite the source database.
3. Apply the reviewed migrations and verify runtime role grants, RLS enabled and FORCE RLS.
4. Compare evidence and audit counts, tenant isolation, actor attribution and review status against the baseline.
5. Verify a new pending evidence can be reviewed once, and that a second decision is rejected.
6. Record elapsed backup and restore time, recovery point, errors, approver and artifact references.
7. Remove test data and temporary storage according to approved retention policy.

## Observability and alerts
- Capture request correlation ID, endpoint, HTTP status, latency and tenant-scoped aggregate counters, without tokens or evidence payloads.
- Monitor authentication denials, permission provider failures, 5xx rates, pool wait time and connection saturation.
- Alert on database transaction rollback spikes, audit trigger errors and migration drift.
- Review whether logs include sensitive actor IDs and minimize retention and access accordingly.
- Define and approve alert thresholds only after measuring staging baselines.

## Stop conditions
Stop and escalate on cross-tenant access, missing audit event, unexpected privilege escalation, failed restore verification, or secrets exposed in logs.

## Acceptance record
Document: environment, test timestamp, CI commit, migration revision, backup location (non-secret reference), recovery duration, observed RPO/RTO, screenshots/log IDs, reviewer, decision and exceptions.

**F1 cannot be marked operational from this document alone.**
