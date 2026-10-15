# EVOLVE v1.8 — Staging security gate

## Purpose
Introduce a fail-closed, server-rendered staging landing page at `/operacoes/real` while preserving the current public demo. This is a **placeholder access gate**, not an authentication system or authorization for production data.

## Behavior
- Without a 32+ character `EVOLVE_STAGING_GATE_SECRET`, access always denies.
- The gate expects a secure, server-provisioned, HMAC-derived cookie. **No public cookie issuance route is implemented**: no visitor can self-activate the gate.
- The page never fetches or writes production process data. Even a recognized gate does not enable process inventory.
- Future OIDC must supersede this gate, validate JWTs server-side, resolve tenant membership, and pass the bearer token to the existing server-only EVOLVE API adapter.

## Acceptance criteria before real pilot
1. Configure OIDC issuer, audience and server session; implement logout and token rotation.
2. Restrict tenant choice to active membership, enforce authorization on every API operation.
3. Deploy FastAPI on HTTPS with non-owner/non-BYPASSRLS PostgreSQL credentials and tenant-scoped RLS.
4. Confirm integration tests for cross-tenant isolation, membership revocation, audit and rollback.
5. Provide a separate protected staging hostname, backup/restore verification and explicit user acceptance.

## Methodology
EVOLVE is the only brand. Agents are allowed only in Execute and Optimize; Assess and Monitor have no dedicated agents.
