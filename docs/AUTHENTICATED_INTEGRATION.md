# Authenticated integration gate

The workspace currently checks an Auth0 session. That does not authorize access to an EVOLVE tenant or prove possession of an API-audience access token.

## Required implementation order

1. Configure Auth0 OIDC and an EVOLVE API audience. Verify SDK v4 token retrieval on the server.
2. Obtain API access tokens in server-only code; never use ID tokens or expose bearer tokens to the browser.
3. FastAPI validates JWT signature, issuer, audience, expiry and subject.
4. Resolve tenant memberships in PostgreSQL; roles and tenant access come only from backend data, never browser claims.
5. Design tenant discovery compatible with RLS and nonprivileged database roles before implementing it.
6. Use the existing process, initiative and Monitor adapters only after successful identity and tenant checks.
7. Test denied membership, expired/wrong-audience tokens, cross-tenant access, audit events, cache behavior and timeouts.

## Blocking prerequisites

A configured identity provider, deployed FastAPI service, PostgreSQL runtime role without bypass-RLS, TLS, test organizations and deployment secrets are still required. Do not enable real-data routes or silently substitute demo data. See STAGING_READINESS.md.
