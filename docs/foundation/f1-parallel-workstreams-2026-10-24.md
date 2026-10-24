# F1 — Parallel execution and acceptance (24 October 2026)

Source of truth: GitHub PR #75 (draft), Manual Mestre EVOLVE. Do not merge or deploy automatically, and do not contract paid services.

| Track | Work | Required proof | Status |
|---|---|---|---|
| A: Identity & authorization | Auth0 verified session, organization membership, evidence action policy, fail closed | negative integration tests and session-to-route test | partial |
| B: Persistence | PostgreSQL driver, tenant and actor transaction context, migration | driver transaction tests, real SQL adapter CRUD, rollback | partial |
| C: Security & audit | RLS, append-only review audit, least privilege | CI with two tenants, immutable audit, role tests | partial |
| D: Concurrency | competing reviewers, single winner | two independent database connections and one audit event | pending |
| E: API integration | server-only evidence read/write/review endpoints | authorized E2E route tests with DB and denied cases | pending |
| F: Operational readiness | environment config, recovery, telemetry, review | verified runbook, CI, sign-off, deployment evidence | pending |

Current confirmed baseline: commit 31c026b has CI #748 SUCCESS and Data Foundation PostgreSQL #159 SUCCESS. The existing evidence-postgres job tests disposable PostgreSQL, not the TypeScript driver. No production persistence, deployment, or acceptance is confirmed.

Work on independent files can proceed in parallel; gates are evaluated together. F1 completion requires all mandatory evidence, not merely passing mocked tests.
