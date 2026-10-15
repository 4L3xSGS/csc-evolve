# EVOLVE v1.7 — Runtime identity and authorization boundary

Status: **scaffold / not production-ready**. Built on top of draft PR #12; this PR must not merge before its dependency is reviewed and integrated.

## BPM CBOK and EVOLVE alignment
Identity, organizational membership, segregation of duties and auditability are cross-cutting controls for Assess → Execute → Monitor → Optimize, supporting Evaluate, Value, Orchestrate, Learn, Validate and Expand.

## Implemented
- Fail-closed server-side membership resolution with UUID tenant validation.
- RBAC/ABAC action gate reusing the v1.6 policy.
- Parameterized transaction-local PostgreSQL context for tenant and actor.
- Unit tests for denial paths, tenant separation and context setup.

## Security boundaries / work remaining
- `VerifiedIdentity` is a **trusted internal DTO, not a token verifier**. Wire a standards-compliant OIDC JWT verifier with fixed issuer/audience, algorithm allowlist, JWKS rotation, expiry/nbf checks, and verified subject; reject client-supplied identity objects.
- Implement a real membership repository and ensure tenant selection is validated against active membership. Re-check revocation as appropriate.
- Implement dedicated least-privilege runtime DB roles; verify no BYPASSRLS, no table ownership, no DDL, no unsafe SECURITY DEFINER access.
- PostgreSQL custom GUCs are **not secure against arbitrary SQL execution**. Parameterized SQL and RLS alone do not establish a hard tenant boundary under SQL injection. Evaluate protected database identity context or tenant-isolated roles before customer data.
- Build request middleware, persistence endpoints, authorization on every resource, secure document storage, structured audit events, and integration tests against real PostgreSQL.
- Ensure transaction rollback and connection pool hygiene on exceptions; never reuse a session with leaked tenant context.
- Resolve v1.3 knowledge schema isolation before enabling it.
- No login, API, production database, deployment, or customer-data onboarding is delivered by this change.
