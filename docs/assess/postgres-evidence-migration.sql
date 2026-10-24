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

-- F1 audit: immutable insert/review trail. Requires migration review before production.
CREATE TABLE IF NOT EXISTS assess_evidence_audit (
 audit_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 tenant_id text NOT NULL,
 assessment_id text NOT NULL,
 evidence_id text NOT NULL,
 action text NOT NULL CHECK (action IN ('created','reviewed')),
 actor_id text NOT NULL,
 happened_at timestamptz NOT NULL DEFAULT now(),
 previous_payload jsonb,
 current_payload jsonb NOT NULL
);
ALTER TABLE assess_evidence_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE assess_evidence_audit FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS assess_evidence_audit_tenant ON assess_evidence_audit;
CREATE POLICY assess_evidence_audit_tenant ON assess_evidence_audit
 FOR SELECT USING (tenant_id = nullif(current_setting('app.tenant_id', true), ''));
-- Runtime role must only SELECT; trigger executes as tightly controlled owner.
CREATE OR REPLACE FUNCTION assess_evidence_audit_trigger() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE actor text;
BEGIN
 actor := nullif(current_setting('app.actor_id', true), '');
 IF actor IS NULL THEN RAISE EXCEPTION 'actor context required'; END IF;
 IF TG_OP = 'INSERT' THEN
   INSERT INTO assess_evidence_audit(tenant_id,assessment_id,evidence_id,action,actor_id,current_payload)
   VALUES (NEW.tenant_id,NEW.assessment_id,NEW.evidence_id,'created',actor,NEW.payload);
 ELSIF TG_OP = 'UPDATE' THEN
   INSERT INTO assess_evidence_audit(tenant_id,assessment_id,evidence_id,action,actor_id,previous_payload,current_payload)
   VALUES (NEW.tenant_id,NEW.assessment_id,NEW.evidence_id,'reviewed',actor,OLD.payload,NEW.payload);
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS assess_evidence_audit_write ON assess_evidence;
CREATE TRIGGER assess_evidence_audit_write AFTER INSERT OR UPDATE ON assess_evidence
 FOR EACH ROW EXECUTE FUNCTION assess_evidence_audit_trigger();
-- Restrict EXECUTE/DDL grants for production; actor setting is application supplied,
-- NOT independent cryptographic proof of identity. Verify trusted API boundary.
