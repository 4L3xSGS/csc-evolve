# ASSESS — Evidence quality gates (initial implementation)

This module establishes a deterministic **in-memory** evidence validation contract for the ASSESS macrocapability. It checks assessment/tenant scope, provenance, human acceptance, duplicate IDs, pending reviews and metric definitions (unit, period, scope). A successful quality gate means only that these minimum structural requirements were met. It **does not** establish factual accuracy, audit assurance, process maturity or authorization to generate a client-ready diagnosis.

## Integration path
1. Persist evidence in a tenant-isolated database with authenticated RBAC before using with real clients.
2. Add API-level authorization, upload scanning, immutable audit events and consent/retention rules.
3. Replace source-inspection smoke tests with runtime behavior tests as the application test harness matures.
4. Connect accepted evidence to the eight ASSESS deliverable generators and human sign-off.

No real client data, external AI execution, paid services or production deployment is included in this change.
