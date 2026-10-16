# EVOLVE v1.9 — Auth0 (Next.js SDK v4)

## Scope
This PR adds real hosted Auth0 login (Universal Login), a server-validated encrypted-cookie session, logout, and a protected `/workspace` route. The existing `/operacoes` demo remains public, and `/operacoes/real` remains separately gated. **Login does not grant tenant membership or real-data access.**

## Configure in Auth0
1. Create a **Regular Web Application** (not a SPA).
2. Enable the **Username-Password-Authentication** database connection for that application, configure email verification and MFA policies in Auth0. Do not implement password handling in EVOLVE.
3. Register Allowed Callback URL: `http://localhost:3000/auth/callback` (and `https://YOUR_PRODUCTION_DOMAIN/auth/callback`).
4. Register Allowed Logout URL: `http://localhost:3000` (and `https://YOUR_PRODUCTION_DOMAIN`).
5. Register Allowed Web Origins for each approved origin.
6. Set the following environment variables in local `.env.local` and separately in Vercel encrypted environment settings (never commit their values):

```env
AUTH0_DOMAIN=your-tenant.us.auth0.com
AUTH0_CLIENT_ID=your-client-id
AUTH0_CLIENT_SECRET=your-client-secret
AUTH0_SECRET=64-hex-characters-from-openssl-rand-hex-32
APP_BASE_URL=http://localhost:3000
```

Use the exact HTTPS canonical production URL in production; do not use wildcard callbacks. For Vercel preview deployments, configure distinct approved origins/credentials.

## Behavior and security
- `/auth/login`, `/auth/callback`, `/auth/logout` are automatically handled by the Auth0 v4 middleware; no custom password or callback implementation.
- `/workspace` is server-guarded with `auth0.getSession()`; a missing session redirects to `/auth/login`.
- SDK-managed HttpOnly, SameSite and secure production cookies, PKCE/state/nonce and session lifecycle.
- `/operacoes` remains demo-only and unauthenticated by design. Do not enter confidential data.
- **Do not enable real-data endpoints** based only on a login. First validate backend JWT audience/issuer, per-organization membership, RBAC, PostgreSQL RLS and audit logs.
- Production activation requires Auth0 account configuration and end-to-end tests in a deployed HTTPS environment.

## Checks
`npm run typecheck`, `npm run lint`, `npm run test:auth`, `npm run build`. CI source-contract tests are not a substitute for interactive OAuth testing.
