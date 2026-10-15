# EVOLVE v1.7 — Security gate evidence

## Automated verification — passed on commit 7c665cf
- CI #159: https://github.com/4L3xSGS/csc-evolve/actions/runs/38784398350 — typecheck, lint, build passed.
- PostgreSQL #26: https://github.com/4L3xSGS/csc-evolve/actions/runs/38784398335 — identity, governance, runtime authorization, process API and database tests passed.

## Security review — production gate HOLD
- PostgreSQL RLS uses user-settable custom GUC `evolve.tenant_id`; it is defense-in-depth, not a hard boundary against arbitrary SQL execution.
- `app/data_access.py` rejects two known privileged usernames, but must also verify no superuser, BYPASSRLS, or ownership privilege on runtime credentials.
- Membership is resolved only after setting tenant context. This requires verified identity, restricted API entrypoints, parametrized SQL, least-privilege runtime DB role and adversarial tenant-isolation tests.
- Add revocation, token forgery, SQL injection, cross-tenant write, transaction rollback, pool reuse and privilege tests using a non-owner role.
- PR #14 has duplicate modules and must be reconciled or superseded.

## Decision
Do not merge PR #15 into main until the above gates are satisfied. This document records evidence, not a production security certification.
