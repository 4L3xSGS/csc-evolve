# EVOLVE v2.0 — API foundation, incremental hardening

## Scope
This increment strengthens the existing **server-only** inventory adapter, introduces a standalone typed process inventory contract, and adds CI checks. It does **not** activate backend connectivity or bypass Auth0 setup.

## Contract
Backend: `GET /v1/organizations/{tenant_id}/processes` with a verified, audience-scoped OIDC access token. Response: `{ "items": [{ "id", "code", "name", "kind", "status" }] }`. Valid kinds: `macroprocess`, `process`, `subprocess`.

## Controls
- Tenant ID must be a UUID, never a client-supplied arbitrary path.
- API base URL must be configured; HTTPS required in production.
- Access token is mandatory; never return mock data on an API failure.
- Requests use `cache: no-store` and a 10-second timeout.
- Backend must independently verify issuer, audience, membership, permissions, PostgreSQL RLS and audit.
- Auth0 login alone is not permission to access an organization.

## Deferred until provider and deployment are configured
1. Register Auth0 API audience, permissions and tenant-membership mapping.
2. Configure secure Next.js server-side access-token retrieval for the API audience.
3. Deploy FastAPI and PostgreSQL in a private/staging environment.
4. Integrate the guarded workspace with the API and test 401/403/503, tenant isolation and audit.
5. Keep the existing demo and real-data surfaces isolated.
