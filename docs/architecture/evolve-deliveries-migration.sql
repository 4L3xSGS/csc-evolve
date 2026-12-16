-- PostgreSQL 16. Apply as migration owner after F1, cycle lineage, PRISMA and library.
BEGIN;
CREATE TABLE public.evolve_deliveries (
 tenant_id text NOT NULL, objective_id text NOT NULL, case_id text NOT NULL,
 stream text NOT NULL CHECK(stream ~ '^(A0[1-8]|calibration|optimize|handoff)$'),
 revision integer NOT NULL CHECK(revision>0), id uuid NOT NULL DEFAULT gen_random_uuid(),
 author text NOT NULL, payload jsonb NOT NULL CHECK(jsonb_typeof(payload)='object'),
 recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(tenant_id,objective_id,case_id,stream,revision),
 UNIQUE(tenant_id,objective_id,id),
 FOREIGN KEY(tenant_id,objective_id,case_id) REFERENCES public.evolve_cases(tenant_id,objective_id,id)
);
CREATE TABLE public.evolve_delivery_reviews (
 tenant_id text NOT NULL,objective_id text NOT NULL,id uuid NOT NULL, author text NOT NULL,
 outcome text NOT NULL CHECK(outcome IN ('approved','returned','rejected')),
 rationale text NOT NULL CHECK(length(trim(rationale)) BETWEEN 1 AND 1500),
 reviewed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(tenant_id,objective_id,id),
 FOREIGN KEY(tenant_id,objective_id,id) REFERENCES public.evolve_deliveries(tenant_id,objective_id,id)
);
DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['evolve_deliveries','evolve_delivery_reviews'] LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY',t);
  EXECUTE format($q$CREATE POLICY delivery_scope ON public.%I USING (
   tenant_id=current_setting('app.tenant_id',true) AND objective_id=current_setting('app.objective_id',true)
   AND EXISTS(SELECT 1 FROM public.f1_assess_objective_reviewers r WHERE r.tenant_id=current_setting('app.tenant_id',true)
    AND r.objective_id=current_setting('app.objective_id',true) AND r.reviewer_id=current_setting('app.actor_id',true) AND r.active)
  )$q$,t);
  EXECUTE format($q$CREATE POLICY authored ON public.%I AS RESTRICTIVE FOR INSERT
    WITH CHECK(author=current_setting('app.actor_id',true))$q$,t);
 END LOOP;
END $$;
CREATE POLICY independent ON public.evolve_delivery_reviews AS RESTRICTIVE FOR INSERT WITH CHECK (
 EXISTS(SELECT 1 FROM public.evolve_deliveries d WHERE d.id=evolve_delivery_reviews.id
  AND (d.stream LIKE 'A0%' OR d.stream='handoff') AND d.author<>current_setting('app.actor_id',true)));
-- Tenant library. Grants are managed by an administrator outside the runtime.
CREATE TABLE public.evolve_library_access (
 tenant_id text NOT NULL,actor_id text NOT NULL,can_write boolean NOT NULL DEFAULT false,
 confidential boolean NOT NULL DEFAULT false,PRIMARY KEY(tenant_id,actor_id)
);
ALTER TABLE public.evolve_library_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evolve_library_access FORCE ROW LEVEL SECURITY;
CREATE POLICY own_grants ON public.evolve_library_access FOR SELECT USING (
 tenant_id=current_setting('app.tenant_id',true) AND actor_id=current_setting('app.actor_id',true));
CREATE POLICY classified ON public.evolve_library_documents AS RESTRICTIVE USING (
 EXISTS(SELECT 1 FROM public.evolve_library_access a WHERE a.tenant_id=evolve_library_documents.tenant_id
  AND (classification='internal' OR owner_id=a.actor_id OR a.confidential))
) WITH CHECK(EXISTS(SELECT 1 FROM public.evolve_library_access a
 WHERE a.tenant_id=evolve_library_documents.tenant_id AND owner_id=a.actor_id AND a.can_write));
CREATE POLICY version_access ON public.evolve_library_versions AS RESTRICTIVE USING (
 EXISTS(SELECT 1 FROM public.evolve_library_documents d WHERE d.tenant_id=evolve_library_versions.tenant_id
  AND d.id=document_id)
) WITH CHECK(created_by=current_setting('app.actor_id',true) AND EXISTS(
 SELECT 1 FROM public.evolve_library_documents d JOIN public.evolve_library_access a USING(tenant_id)
 WHERE d.tenant_id=evolve_library_versions.tenant_id AND d.id=document_id AND d.owner_id=a.actor_id AND a.can_write));
CREATE UNIQUE INDEX library_single_object ON public.evolve_library_versions(tenant_id,storage_key);
CREATE TABLE public.evolve_library_content (
 tenant_id text NOT NULL, storage_key text NOT NULL, content bytea NOT NULL CHECK(octet_length(content) BETWEEN 1 AND 2097152),
 PRIMARY KEY(tenant_id,storage_key),
 FOREIGN KEY(tenant_id,storage_key) REFERENCES public.evolve_library_versions(tenant_id,storage_key) DEFERRABLE INITIALLY DEFERRED
);
ALTER TABLE public.evolve_library_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evolve_library_content FORCE ROW LEVEL SECURITY;
CREATE POLICY read_content ON public.evolve_library_content FOR SELECT USING (
 tenant_id=current_setting('app.tenant_id',true) AND EXISTS(SELECT 1 FROM public.evolve_library_versions v
  WHERE v.tenant_id=evolve_library_content.tenant_id AND v.storage_key=evolve_library_content.storage_key));
CREATE POLICY write_content ON public.evolve_library_content FOR INSERT WITH CHECK (
 EXISTS(SELECT 1 FROM public.evolve_library_access a WHERE a.tenant_id=evolve_library_content.tenant_id AND a.can_write));
ALTER TABLE public.evolve_library_audit ADD COLUMN accessed_version integer;
CREATE POLICY library_actor ON public.evolve_library_audit AS RESTRICTIVE FOR INSERT WITH CHECK (
 actor_id=current_setting('app.actor_id',true) AND EXISTS(SELECT 1 FROM public.evolve_library_documents d
 WHERE d.tenant_id=evolve_library_audit.tenant_id AND d.id=document_id));

-- Bind one measurement definition to an accepted delivery in the same case.
CREATE UNIQUE INDEX action_scope_case ON public.evolve_actions(tenant_id,objective_id,case_id,id);
CREATE UNIQUE INDEX metric_scope_case ON public.evolve_metrics(tenant_id,objective_id,case_id,id);
CREATE TABLE public.evolve_metric_acceptances (
 tenant_id text NOT NULL,objective_id text NOT NULL,case_id text NOT NULL,metric_id text NOT NULL,
 action_id text NOT NULL,delivery_id uuid NOT NULL,accepted_by text NOT NULL,
 PRIMARY KEY(tenant_id,objective_id,metric_id),
 FOREIGN KEY(tenant_id,objective_id,case_id,metric_id) REFERENCES public.evolve_metrics(tenant_id,objective_id,case_id,id),
 FOREIGN KEY(tenant_id,objective_id,case_id,action_id) REFERENCES public.evolve_actions(tenant_id,objective_id,case_id,id),
 FOREIGN KEY(tenant_id,objective_id,delivery_id) REFERENCES public.evolve_delivery_reviews(tenant_id,objective_id,id)
);
ALTER TABLE public.evolve_metric_acceptances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evolve_metric_acceptances FORCE ROW LEVEL SECURITY;
CREATE POLICY assigned_metric ON public.evolve_metric_acceptances USING (
 tenant_id=current_setting('app.tenant_id',true) AND objective_id=current_setting('app.objective_id',true)
 AND EXISTS (SELECT 1 FROM public.evolve_deliveries d JOIN public.evolve_delivery_reviews r USING(tenant_id,objective_id,id)
  WHERE d.tenant_id=evolve_metric_acceptances.tenant_id AND d.objective_id=evolve_metric_acceptances.objective_id
   AND d.id=delivery_id AND d.stream='handoff' AND d.case_id=evolve_metric_acceptances.case_id
   AND d.payload->>'action'=action_id AND d.payload->>'metric'=metric_id AND r.outcome='approved' AND r.author=accepted_by));
CREATE POLICY acceptor ON public.evolve_metric_acceptances AS RESTRICTIVE FOR INSERT WITH CHECK (
 accepted_by=current_setting('app.actor_id',true));
CREATE VIEW public.evolve_current_handoffs WITH(security_invoker=true) AS
 SELECT h.*,d.payload FROM public.evolve_metric_acceptances h
 JOIN public.evolve_deliveries d ON d.tenant_id=h.tenant_id AND d.objective_id=h.objective_id AND d.id=h.delivery_id
 JOIN public.evolve_actions a ON a.tenant_id=h.tenant_id AND a.objective_id=h.objective_id AND a.id=h.action_id
 JOIN public.evolve_cases c ON c.tenant_id=h.tenant_id AND c.objective_id=h.objective_id AND c.id=h.case_id
 WHERE c.status='approved' AND a.status='completed' AND jsonb_array_length(d.payload->'refs')>0
  AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(d.payload->'refs') src WHERE NOT EXISTS(
   SELECT 1 FROM public.evolve_evidence e JOIN public.f1_assess_objective_evidence f
   ON f.tenant_id=e.tenant_id AND f.objective_id=e.objective_id AND f.evidence_ref=e.source_ref AND f.active
   WHERE e.tenant_id=h.tenant_id AND e.objective_id=h.objective_id AND e.case_id=h.case_id
     AND e.id=src->>'id' AND e.source_ref=src->>'ref'));
-- No historic linkage inferred. A withdrawn comparison source invalidates the report throughout the cycle.
ALTER TABLE public.evolve_optimizations ADD COLUMN report_id uuid,
 ADD FOREIGN KEY(tenant_id,objective_id,report_id) REFERENCES public.evolve_deliveries(tenant_id,objective_id,id);
CREATE POLICY supported_report ON public.evolve_optimizations AS RESTRICTIVE USING (
 report_id IS NULL OR EXISTS(SELECT 1 FROM public.evolve_deliveries d JOIN public.evolve_current_handoffs h
  ON h.tenant_id=d.tenant_id AND h.objective_id=d.objective_id AND h.case_id=d.case_id AND h.metric_id=d.payload->>'metric'
  WHERE d.tenant_id=evolve_optimizations.tenant_id AND d.objective_id=evolve_optimizations.objective_id
   AND d.id=report_id AND d.stream='optimize' AND d.case_id=evolve_optimizations.case_id
   AND d.payload->>'measurement'=evolve_optimizations.observation_id AND jsonb_array_length(d.payload->'sources')>1
   AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(d.payload->'sources') src WHERE NOT EXISTS(
    SELECT 1 FROM public.evolve_active_measurements m WHERE m.tenant_id=d.tenant_id AND m.objective_id=d.objective_id
     AND m.case_id=d.case_id AND m.metric_id=h.metric_id AND m.observation_id=src->>'id'
     AND m.source_ref=src->>'ref' AND m.value::text=src->>'value'))));
CREATE POLICY independent_report ON public.evolve_optimizations AS RESTRICTIVE FOR UPDATE WITH CHECK (
 report_id IS NULL OR decision<>'approved' OR created_by<>current_setting('app.actor_id',true));
CREATE TABLE public.evolve_benefit_reviewers (
 tenant_id text NOT NULL,objective_id text NOT NULL,actor_id text NOT NULL,PRIMARY KEY(tenant_id,objective_id,actor_id)
);
ALTER TABLE public.evolve_benefit_reviewers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evolve_benefit_reviewers FORCE ROW LEVEL SECURITY;
CREATE POLICY finance_self ON public.evolve_benefit_reviewers FOR SELECT USING (
 tenant_id=current_setting('app.tenant_id',true) AND objective_id=current_setting('app.objective_id',true)
 AND actor_id=current_setting('app.actor_id',true));
CREATE TABLE public.evolve_benefits (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),tenant_id text NOT NULL,objective_id text NOT NULL,case_id text NOT NULL,
 observation_id text NOT NULL,business_id uuid NOT NULL,scenario text NOT NULL,event_key text NOT NULL,
 expected_cents bigint NOT NULL CHECK(expected_cents>=0),actual_cents bigint NOT NULL,author text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),validator text,rationale text,validated_at timestamptz,
 CHECK((validator IS NULL AND rationale IS NULL AND validated_at IS NULL) OR
       (validator IS NOT NULL AND validator<>author AND rationale IS NOT NULL AND length(trim(rationale))>0 AND validated_at IS NOT NULL)),
 UNIQUE(tenant_id,event_key),UNIQUE(tenant_id,observation_id),
 FOREIGN KEY(tenant_id,objective_id,business_id) REFERENCES public.evolve_delivery_reviews(tenant_id,objective_id,id),
 FOREIGN KEY(tenant_id,objective_id,observation_id) REFERENCES public.evolve_observations(tenant_id,objective_id,id)
);
ALTER TABLE public.evolve_benefits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evolve_benefits FORCE ROW LEVEL SECURITY;
CREATE POLICY supported_claim ON public.evolve_benefits USING (
 tenant_id=current_setting('app.tenant_id',true) AND objective_id=current_setting('app.objective_id',true)
 AND EXISTS(SELECT 1 FROM public.evolve_active_measurements m JOIN public.evolve_current_handoffs h USING(tenant_id,objective_id,case_id,metric_id)
   WHERE m.tenant_id=evolve_benefits.tenant_id AND m.objective_id=evolve_benefits.objective_id AND m.case_id=evolve_benefits.case_id
   AND m.observation_id=evolve_benefits.observation_id)
 AND EXISTS(SELECT 1 FROM public.evolve_deliveries d JOIN public.evolve_delivery_reviews r USING(tenant_id,objective_id,id)
   WHERE d.tenant_id=evolve_benefits.tenant_id AND d.objective_id=evolve_benefits.objective_id AND d.case_id=evolve_benefits.case_id
    AND d.id=business_id AND d.stream='A07' AND r.outcome='approved'
    AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(d.payload->'refs') src WHERE NOT EXISTS(
      SELECT 1 FROM public.evolve_evidence e JOIN public.f1_assess_objective_evidence f ON f.tenant_id=e.tenant_id
       AND f.objective_id=e.objective_id AND f.evidence_ref=e.source_ref AND f.active
       WHERE e.tenant_id=d.tenant_id AND e.objective_id=d.objective_id AND e.case_id=d.case_id
         AND e.id=src->>'id' AND e.source_ref=src->>'ref'))));
CREATE POLICY claim_owner ON public.evolve_benefits AS RESTRICTIVE FOR INSERT WITH CHECK(
 author=current_setting('app.actor_id',true) AND validator IS NULL);
CREATE POLICY financial_review ON public.evolve_benefits AS RESTRICTIVE FOR UPDATE USING (
 validator IS NULL AND author<>current_setting('app.actor_id',true)
 AND EXISTS(SELECT 1 FROM public.evolve_benefit_reviewers)) WITH CHECK (validator=current_setting('app.actor_id',true));
COMMIT;
