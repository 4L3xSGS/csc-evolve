# EVOLVE — OIDC deployment preflight (v1.8)

The EVOLVE frontend remains a demo. This increment adds server-side configuration readiness only; **it does not authenticate users or grant access**.

## Required environment variables (secrets belong only in hosting secret storage)
- `EVOLVE_OIDC_ISSUER`: trusted HTTPS issuer.
- `EVOLVE_OIDC_AUDIENCE`: audience accepted by FastAPI.
- `EVOLVE_OIDC_CLIENT_ID`, `EVOLVE_OIDC_CLIENT_SECRET`: confidential web client registration.
- `EVOLVE_SESSION_SECRET`: randomly generated secret, at least 32 characters.
- `EVOLVE_API_BASE_URL`: HTTPS URL for separately deployed FastAPI backend.

Do not commit actual secret values. Avoid exposing credentials via `NEXT_PUBLIC_` environment variables.

## Next implementation increment
1. Choose/configure an OIDC provider and callback URLs for preview and production.
2. Implement authorization-code + PKCE login with CSRF state, nonce, secure HttpOnly SameSite cookies, refresh/logout and server-side session.
3. Validate token issuer, audience, signature, expiry and claims; never trust roles or tenant IDs in client-provided claims.
4. Query active memberships from the backend and enforce tenant-scoped authorization on every request.
5. Connect the process inventory to the server-only API adapter; retain demo mode separately.
6. Run negative security tests, multi-tenant RLS tests and staging acceptance tests.

Agents remain restricted to Execute and Optimize. No real data is enabled by this preflight.
