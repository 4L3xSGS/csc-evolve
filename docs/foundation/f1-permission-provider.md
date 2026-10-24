# F1 — Permission provider increment (2026-10-24)

Added a server-only HTTP provider that requires a separate protected backend `GET /v1/evidence/permissions?organization_id=<tenant>`, validates response actor/tenant and explicit action permissions, and denies when the backend is absent or returns errors. This is a **contract and client implementation only**: the backend endpoint does not yet exist and no route uses this provider. It is intentionally fail-closed.

New source-contract tests validate defensive source invariants; they are not runtime authorization integration tests. CI result not yet confirmed.

Next: implement the authenticated backend endpoint using trusted identity and DB-backed role bindings, add runtime tests with mocked and real backend responses, and connect the evidence route only after verification. No automatic merge, no paid services.
