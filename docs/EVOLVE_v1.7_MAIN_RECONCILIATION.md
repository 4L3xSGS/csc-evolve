# EVOLVE v1.7 — Reconciliation against main

This branch starts from current main after PR #12 merged. It is intentionally separate from PR #14 to avoid copying redundant OIDC, PostgreSQL and policy implementations.

## Implemented
- A single runtime authorization module converts only server-side active membership query results into a principal.
- Existing OIDC verification in `app.identity` is reused, not duplicated.
- Existing `app.data_access.tenant_session` delegates policy checks to the unified module.
- Unit tests cover missing memberships, invalid roles, invalid tenant identifiers, cross-tenant access and forbidden actions.

## Release gates (NOT complete)
- Execute unit and real PostgreSQL integration tests in CI; no green run is claimed.
- Validate database role privileges, RLS and membership bootstrap under real PostgreSQL.
- Confirm API routes and authorization outcomes through integration tests.
- Review PR #14 for closure/supersession only after this replacement is validated.
- Do not merge or onboard customer data before passing security checks.

## Methodology
BPM CBOK 4.0 is a conceptual reference; EVOLVE original method: Assess, Execute, Monitor, Optimize and Evaluate, Value, Orchestrate, Learn, Validate, Expand.
