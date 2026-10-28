-- F1 evidence review audit; migration proposal. Run only after schema review.
-- Review updates must set app.actor_id transaction-locally from verified identity.
CREATE TABLE IF NOT EXISTS assess_evidence_review_audit (
  audit_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id text NOT NULL,
  assessment_id text NOT NULL,
  evidence_id text NOT NULL,
  actor_id text NOT NULL,
  old_review text NOT NULL,
  new_review text NOT NULL,
  reviewed_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE assess_evidence_review_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE assess_evidence_review_audit FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS assess_evidence_review_audit_tenant ON assess_evidence_review_audit;
CREATE POLICY assess_evidence_review_audit_tenant ON assess_evidence_review_audit
 FOR SELECT USING (tenant_id = nullif(current_setting('app.tenant_id', true), ''));
DROP POLICY IF EXISTS assess_evidence_review_audit_insert ON assess_evidence_review_audit;
CREATE POLICY assess_evidence_review_audit_insert ON assess_evidence_review_audit
 FOR INSERT WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')
   AND actor_id = nullif(current_setting('app.actor_id', true), ''));
CREATE OR REPLACE FUNCTION assess_evidence_review_audit_fn()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER AS $$
DECLARE actor text;
BEGIN
 IF OLD.payload->>'review' IS DISTINCT FROM NEW.payload->>'review' THEN
  actor := nullif(current_setting('app.actor_id', true), '');
  IF actor IS NULL THEN RAISE EXCEPTION 'verified review actor required'; END IF;
  IF OLD.payload->>'review' IS DISTINCT FROM 'pending' OR
     NEW.payload->>'review' NOT IN ('accepted', 'rejected') THEN
    RAISE EXCEPTION 'invalid review transition';
  END IF;
  INSERT INTO assess_evidence_review_audit
    (tenant_id, assessment_id, evidence_id, actor_id, old_review, new_review)
  VALUES (NEW.tenant_id, NEW.assessment_id, NEW.evidence_id, actor,
          OLD.payload->>'review', NEW.payload->>'review');
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS assess_evidence_review_audit_trigger ON assess_evidence;
CREATE TRIGGER assess_evidence_review_audit_trigger
 AFTER UPDATE OF payload ON assess_evidence
 FOR EACH ROW EXECUTE FUNCTION assess_evidence_review_audit_fn();
-- Runtime role must receive INSERT on audit table, USAGE on identity sequence,
-- SELECT scoped by RLS; NEVER UPDATE/DELETE/TRUNCATE audit.
-- This audit records actor claimed by trusted app transaction, not cryptographic proof.
