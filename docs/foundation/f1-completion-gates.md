# F1 — Security, persistence and acceptance gates (2026-10-24)

## Purpose
F1 is the shared foundation for ASSESS, EXECUTE, MONITOR and OPTIMIZE. The six EVOLVE methodological capabilities (Evaluate, Value, Orchestrate, Learn, Validate, Expand) require reliable evidence, accountable decisions, secure organization boundaries and measurable outcomes.

## Verified code versus operational readiness
- PR #12 merged: PostgreSQL foundation, composite organization keys, RLS, audit trigger and database CI tests. This does not prove an active customer database.
- PR #75 draft: ASSESS evidence model, quality gates, memory test double, SQL adapter with transaction-scoped tenant setting, proposed migration and mocked SQL tests. No real DB driver is connected here.
- Auth0 SDK and organization-access verifier exist in the codebase. Neither is proof that the evidence API resolves identity and per-action permissions from a verified server session.
- No verified deployment, customer acceptance, production audit or backup/restore drill.

## F1 completion gates
| Gate | Requirement | Proof | Current |
|---|---|---|---|
| F1-01 | Verified session, tenant membership, action-level read/write/review permission; fail closed | Negative authorization integration tests | Pending |
| F1-02 | Durable PostgreSQL evidence repository, transactional operations, migrations and rollback | Real DB integration test | Pending |
| F1-03 | RLS enforced with non-owner, non-BYPASSRLS application role | Two-tenant negative tests with real PostgreSQL | Pending for evidence |
| F1-04 | Append-only audit for creation and review, including actor and timestamp | Database integrity and audit tests | Pending for evidence |
| F1-05 | Document and process registry reuse across capabilities | E2E read/write/ownership test | Pending |
| F1-06 | KPI catalog and measurement persistence | Database tests with formula/source/period | Pending |
| F1-07 | Security, recovery, data retention and observability | Threat model, rollback and recovery evidence | Pending |
| F1-08 | Functional sign-off and deployment status independently recorded | CI run, reviewer sign-off, deployment URL and smoke test | Pending |

## Immediate next implementation
1. Build a server-only session-to-evidence-access adapter. Do not trust tenant, actor or permissions from browser input. Membership alone does not grant evidence:write or evidence:review.
2. Reconcile proposed assess_evidence schema with existing evolve schema and naming. Use dedicated runtime DB role, no table ownership or BYPASSRLS.
3. Add append-only audit and immutable reviewer attribution, including a rule for separation of duties when required by business policy.
4. Add real PostgreSQL tests in ephemeral existing GitHub CI infrastructure; no customer DB or paid services.
5. Keep PR #75 draft until tests and review. Do not merge automatically.

## Methodological traceability
EVALUATE: evidence provenance and scope; VALUE: defensible baselines and benefits; ORCHESTRATE: role and workflow authorization; LEARN: immutable decision history; VALIDATE: acceptance gates and CI/integration proof; EXPAND: tenant-safe replication. F1 underpins all four macrocapacities, starting with NextDrop ASSESS A01–A08.

## References
ABPMP BPM CBOK 4.0 (process governance), ISO 9001 process approach and traceability, OWASP ASVS (authentication and access control), PostgreSQL Row Security Policies (database isolation), NIST AI RMF (governed AI). These are reference practices, not certifications of EVOLVE.
