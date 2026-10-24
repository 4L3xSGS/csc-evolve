# F1 — Verified identity to evidence permission boundary

Implementation on the draft PR #75 branch: `src/lib/assess-evidence-auth.ts`.

The server-only resolver obtains Auth0 session subject and access token, verifies organization membership with the existing protected EVOLVE API, then requires a **separate trusted authorization provider** to return explicit `evidence:read`, `evidence:write` or `evidence:review` permissions bound to the same tenant and subject. Membership never automatically grants write or review. Empty permission sets are valid and deny all actions.

**Not yet complete:** No trusted action-level backend provider is connected; no evidence route uses this resolver; no real DB persistence or audit is connected. Do not expose a provider backed by unverified browser claims. Verify Auth0 SDK runtime token semantics and exercise negative tests in CI before integration. Review separation-of-duties requirements and fail closed on provider errors.

Traceability: EVOLVE Orchestrate (roles and decision rights), Validate (review provenance), Evaluate (trusted evidence), Learn (audit), Value (reliable baselines), Expand (tenant-safe scale). Applies first to ASSESS and later to all macrocapacities.

References: OWASP ASVS authorization and least privilege; NIST AI RMF Govern/Manage; BPM CBOK process governance. No new paid services, merge or deployment.
