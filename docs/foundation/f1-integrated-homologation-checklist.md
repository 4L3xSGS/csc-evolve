# F1 — Integrated homologation and operational acceptance

Status: **not approved**. This checklist is a gate, not evidence of completion. No production deployment, merge or paid infrastructure is authorized.

## Environment prerequisites
- A dedicated disposable staging PostgreSQL instance with a non-owner, NOBYPASSRLS runtime role and reviewed migrations.
- Auth0 staging test identities for reader, writer, reviewer, nonmember and two distinct organizations.
- Verified organization membership endpoint and independently authenticated evidence permissions provider.
- Server-side EVOLVE_EVIDENCE_DATABASE_URL and EVOLVE_API_BASE_URL; no secrets in logs, client bundles or repository.
- A staging URL with explicit access controls, distinct from production.

## Integrated HTTP acceptance
1. Unauthenticated GET/POST/review is rejected, without querying the database.
2. A valid reader can list evidence only for its organization and assessment.
3. A reader cannot create or review; a writer cannot review; a reviewer may approve/reject only with explicit permission.
4. A user from tenant B cannot read, create or review tenant A records even by guessing URLs or IDs.
5. Malformed JSON, invalid dates, forged reviewer metadata and incomplete metrics are rejected without persistence.
6. A new evidence record is pending; review requires a verified actor and produces exactly one append-only audit event.
7. Two independent reviewer sessions racing on the same pending evidence produce exactly one accepted decision and one audit event.
8. Revoked membership/permission is denied at the next request, not silently cached.
9. Backend authorization outage and database outage fail closed; responses disclose no credentials or SQL details.
10. Trace IDs, request metrics, database errors and audit events are observable without storing access tokens or sensitive payloads.

## Operations and recovery
- Demonstrate migration up and rollback procedure on disposable data, with ownership and privilege checks.
- Document backup, restore and recovery-time evidence on staging; do not claim production resilience from CI.
- Define alert thresholds for failed auth, DB pool saturation, 5xx and audit insertion failures.
- Record evidence URLs, CI run, test timestamps, approver, known exceptions and a rollback decision.

## Decision
F1 remains **in progress** until all critical gates are evidenced and reviewed. CI with mocks and ephemeral PostgreSQL is necessary but not sufficient.
