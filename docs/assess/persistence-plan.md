# ASSESS — Storage and isolation milestone

The in-memory adapter is a **test double only**, not durable storage. It exercises tenant-qualified keys, permission gates, defensive copying, reviewer attribution and no second review. Authentication remains external and the supplied access context must NEVER be trusted directly from a browser request.

Production prerequisites:
1. Select a database within the existing approved infrastructure (no new paid services).
2. Create a tenant/assessment/evidence composite key, row-level tenant access policy, migration and rollback plan.
3. Resolve tenant and actor from a verified server-side session, not request payload.
4. Implement atomic insert/review operations, durable append-only audit events, backups, encryption and retention.
5. Run integration tests against a real database including two-tenant negative tests and concurrent reviews.

Do not claim this milestone provides production persistence or deploy it as such.
