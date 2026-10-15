# EVOLVE v1.8 — Portal & Backend Integration Contract

## Scope and decision
EVOLVE is the official name. The original Assess → Execute → Monitor → Optimize methodology remains unchanged. AI agents are restricted to **Execute** and **Optimize**. Assess and Monitor use structured and deterministic workflows, without dedicated agents.

## Delivered in this branch
- Server-only typed adapter for the existing protected FastAPI `GET /v1/organizations/{tenant_id}/processes`.
- Explicit bearer token boundary, tenant UUID validation, HTTPS enforcement in production, request timeout, no-store cache and fail-closed error handling.
- Response shape validation. No fallback to demo data when the API is unavailable.

## Not yet delivered
- Server-side OIDC session management and membership-aware tenant selection.
- Secure Next.js route or server component wired to an authenticated session.
- Portal CRUD migration, UI error/loading states, integration tests with a real non-privileged PostgreSQL role, staging configuration.
- Execute and Optimize agent invocation from the portal.

## Security gates before enabling live data
1. Integrate OIDC login and server-side session; do not store bearer tokens in localStorage or expose them in query strings.
2. Resolve the tenant from authorized membership, never blindly from a client-selected tenant.
3. Configure `EVOLVE_API_BASE_URL` in the hosting environment, pointing to a separately deployed HTTPS FastAPI service.
4. Verify non-owner DB credentials, RLS isolation, revocation and auditing with real PostgreSQL.
5. Keep demonstration UI clearly labeled and use synthetic data until these gates pass.

## Testing
Run `npm run typecheck`, `npm run lint`, `npm run build` in CI. Add contract tests using mocked fetch, then authenticated end-to-end tests before switching the catalog from demo to API data.

This branch is a **foundation**, not a claim of completed portal/backend integration or production readiness.
