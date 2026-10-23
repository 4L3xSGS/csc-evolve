-- PostgreSQL migration proposal; not executed against any database.
-- Run using a dedicated application role without BYPASSRLS or table ownership privileges.
CREATE TABLE IF NOT EXISTS assess_evidence (
 tenant_id text NOT NULL,
 assessment_id text NOT NULL,
 evidence_id text NOT NULL,
 payload jsonb NOT NULL,
 PRIMARY KEY (tenant_id, assessment_id, evidence_id),
 CHECK (length(tenant_id) > 0 AND length(assessment_id) > 0 AND length(evidence_id) > 0)
);
ALTER TABLE assess_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE assess_evidence FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS assess_evidence_tenant ON assess_evidence;
CREATE POLICY assess_evidence_tenant ON assess_evidence
 USING (tenant_id = nullif(current_setting('app.tenant_id', true), ''))
 WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), ''));
-- IMPORTANT: set_config('app.tenant_id', ..., true) is transaction-local.
-- It is not an authentication mechanism: only server-side verified sessions may supply tenantId.
-- Production requires dedicated app DB role, immutable audit table, migration rollback and real DB tests.
