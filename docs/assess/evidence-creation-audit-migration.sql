-- F1 creation audit: append-only tenant-scoped record, applied after evidence table migration.
CREATE TABLE IF NOT EXISTS public.assess_evidence_creation_audit (
 audit_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 tenant_id text NOT NULL,
 assessment_id text NOT NULL,
 evidence_id text NOT NULL,
 actor_id text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE public.assess_evidence_creation_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assess_evidence_creation_audit FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS assess_evidence_creation_audit_select ON public.assess_evidence_creation_audit;
CREATE POLICY assess_evidence_creation_audit_select ON public.assess_evidence_creation_audit
 FOR SELECT USING (tenant_id = nullif(current_setting('app.tenant_id', true), ''));
DROP POLICY IF EXISTS assess_evidence_creation_audit_insert ON public.assess_evidence_creation_audit;
CREATE POLICY assess_evidence_creation_audit_insert ON public.assess_evidence_creation_audit
 FOR INSERT WITH CHECK (
 tenant_id = nullif(current_setting('app.tenant_id', true), '')
 AND actor_id = nullif(current_setting('app.actor_id', true), '')
);
CREATE OR REPLACE FUNCTION public.assess_evidence_creation_audit_fn()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER AS $function$
DECLARE actor text;
BEGIN
 actor := nullif(current_setting('app.actor_id', true), '');
 IF actor IS NULL THEN RAISE EXCEPTION 'verified creation actor required'; END IF;
 INSERT INTO public.assess_evidence_creation_audit(tenant_id, assessment_id, evidence_id, actor_id)
 VALUES (NEW.tenant_id, NEW.assessment_id, NEW.evidence_id, actor);
 RETURN NEW;
END $function$;
DROP TRIGGER IF EXISTS assess_evidence_creation_audit_trigger ON public.assess_evidence;
CREATE TRIGGER assess_evidence_creation_audit_trigger
 AFTER INSERT ON public.assess_evidence
 FOR EACH ROW EXECUTE FUNCTION public.assess_evidence_creation_audit_fn();
-- Runtime role: SELECT/INSERT only; no UPDATE/DELETE/TRUNCATE.
-- Session actor setting is trusted only when populated by the authenticated server boundary.
