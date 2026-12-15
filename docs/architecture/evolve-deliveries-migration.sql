-- PostgreSQL 16. Apply as migration owner after F1, cycle lineage, PRISMA and library.
BEGIN;
CREATE TABLE public.evolve_deliveries (
 tenant_id text NOT NULL, objective_id text NOT NULL, case_id text NOT NULL,
 stream text NOT NULL CHECK(stream ~ '^(A0[1-8]|calibration|optimize)$'),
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
  AND d.stream LIKE 'A0%' AND d.author<>current_setting('app.actor_id',true)));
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
COMMIT;
