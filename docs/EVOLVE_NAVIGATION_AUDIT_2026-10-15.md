# EVOLVE — Audit of navigation and integration status (2026-10-15)

## Verified from source code
- Landing-page links for Assess, Execute, Monitor and Optimize were previously generic. All four stage pages already exist at `/jornada/{slug}`; landing links have been corrected to exact destinations.
- Sidebar placeholder labels Biblioteca, Agentes de IA and Configurações previously linked to unrelated pages. They are now explicitly non-clickable, marked **Em breve**.
- The header search was not an input and did nothing. It now acts as a clearly labeled link to the existing searchable process catalog.
- The displayed organization is a hard-coded demonstration label, not a tenant switcher. Removed the misleading dropdown indicator.
- Process and initiative CRUD in the portal use component-local state only; changes vanish on refresh. The executive dashboard reads independent hard-coded demonstration datasets. This is not a persistent application.
- Existing backend FastAPI inventory endpoints require OIDC bearer tokens and membership-based PostgreSQL access. Frontend API contract exists but is not yet wired to a verified user session.
- Real-operations staging gate is a deny-by-default placeholder and does not provide user authentication.
- Agent UI for Execute/Optimize is not yet connected. No dedicated agents in Assess/Monitor, per EVOLVE scope.

## Follow-up actions (separate PRs)
1. Add route smoke tests and tests that reject nonexistent or misleading navigation targets.
2. Consolidate shared shell/design between landing page and subpages.
3. Implement real OIDC server-side sessions and membership-aware tenant selection before enabling real process inventory.
4. Connect CRUD and executive indicators to the same persisted API; show explicit errors, loading and demo labels.
5. Verify deployed Vercel URL, protection settings and route behavior with browser-based smoke tests.

## Deployment
This PR must pass CI and merge into main before the Vercel deployment is expected to update. No claim of deployed verification is made.
