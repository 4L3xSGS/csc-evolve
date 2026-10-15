# EVOLVE v1.7 — OIDC and membership integration (in progress)

## Implemented
- Server-configured OIDC issuer, audience, HTTPS JWKS endpoint and fixed signing algorithm.
- PyJWT signature, expiry, issued-at, issuer and audience checks; verified subject mapping.
- Parameterized PostgreSQL membership lookup and role mapping.
- Unit tests with mocked cryptographic verification and database access.

## Critical production blockers
1. Wire token verification into FastAPI middleware/dependencies. The verifier is not yet called by API routes.
2. Use issuer discovery and pin/validate JWKS URL and keys, TLS, timeouts, rotation and supported algorithm. Configure actual identity provider, access-token type, token revocation strategy and scopes.
3. **Membership bootstrap:** RLS in v1.6 prevents reading memberships without tenant context. The current repository requires a separately controlled identity-lookup database connection, which is NOT implemented or granted. Do not use migration owner or unrestricted runtime role.
4. Consider trusted SECURITY DEFINER lookup function with tightly restricted EXECUTE privileges and fixed search_path, or an external membership service. Test that it cannot disclose other tenants' records.
5. Run real PostgreSQL integration tests for membership revocation, two-tenant isolation, transaction pooling and failed requests.
6. GUC-based tenant RLS remains vulnerable if arbitrary SQL can execute. Do not onboard customer data until this boundary is hardened.
7. The existing portal is not integrated, and no login or deployment is configured.

## Traceability
Identity and role checks protect the Assess → Execute → Monitor → Optimize lifecycle and the EVOLVE Evaluate, Value, Orchestrate, Learn, Validate, Expand dimensions. No BPM CBOK certification is implied.
