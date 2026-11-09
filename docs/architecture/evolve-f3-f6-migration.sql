-- EVOLVE F3-F6 shared model. PROPOSAL ONLY; do not apply to production.
-- Execute migrations with schema owner; runtime must be a distinct NOBYPASSRLS role.
CREATE TABLE IF NOT EXISTS public.evolve_cases (
 id text PRIMARY KEY, tenant_id text NOT NULL, objective_id text NOT NULL,
 title text NOT NULL, phase text NOT NULL CHECK (phase IN ('assess','execute','monitor','optimize')),
 status text NOT NULL CHECK (status IN ('draft','awaiting_approval','approved','in_progress','blocked','completed','cancelled')),
 version integer NOT NULL DEFAULT 1 CHECK (version > 0),
 created_by text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (tenant_id, objective_id, id)
);
CREATE TABLE IF NOT EXISTS public.evolve_evidence (
 id text PRIMARY KEY, tenant_id text NOT NULL, objective_id text NOT NULL,
 case_id text NOT NULL, source_ref text NOT NULL, captured_at timestamptz NOT NULL,
 created_by text NOT NULL,
 FOREIGN KEY (tenant_id,objective_id,case_id) REFERENCES public.evolve_cases(tenant_id,objective_id,id)
);
CREATE TABLE IF NOT EXISTS public.evolve_actions (
 id text PRIMARY KEY, tenant_id text NOT NULL, objective_id text NOT NULL,
 case_id text NOT NULL, description text NOT NULL, owner_id text NOT NULL,
 due_at timestamptz, status text NOT NULL DEFAULT 'draft'
 CHECK (status IN ('draft','awaiting_approval','approved','in_progress','blocked','completed','cancelled')),
 version integer NOT NULL DEFAULT 1 CHECK (version > 0),
 created_by text NOT NULL,
 FOREIGN KEY (tenant_id,objective_id,case_id) REFERENCES public.evolve_cases(tenant_id,objective_id,id)
);
CREATE TABLE IF NOT EXISTS public.evolve_audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, tenant_id text NOT NULL,
 objective_id text NOT NULL, entity_id text NOT NULL, actor_id text NOT NULL,
 event_type text NOT NULL, payload jsonb NOT NULL DEFAULT '{}'::jsonb,
 occurred_at timestamptz NOT NULL DEFAULT now()
);
DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['evolve_cases','evolve_evidence','evolve_actions','evolve_audit']
 LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY',t);
  EXECUTE format('DROP POLICY IF EXISTS evolve_scope ON public.%I',t);
  EXECUTE format($policy$CREATE POLICY evolve_scope ON public.%I
   USING (tenant_id = nullif(current_setting('app.tenant_id', true),'')
    AND objective_id = nullif(current_setting('app.objective_id', true),''))
   WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true),'')
    AND objective_id = nullif(current_setting('app.objective_id', true),''))$policy$,t);
 END LOOP;
END $$;
CREATE TABLE IF NOT EXISTS public.evolve_metrics (
 id text PRIMARY KEY, tenant_id text NOT NULL, objective_id text NOT NULL,
 case_id text NOT NULL, name text NOT NULL, unit text NOT NULL,
 baseline numeric, target numeric NOT NULL, direction text NOT NULL CHECK (direction IN ('increase','decrease')),
 created_by text NOT NULL,
 FOREIGN KEY (tenant_id,objective_id,case_id) REFERENCES public.evolve_cases(tenant_id,objective_id,id),
 UNIQUE (tenant_id,objective_id,id)
);
CREATE TABLE IF NOT EXISTS public.evolve_observations (
 id text PRIMARY KEY, tenant_id text NOT NULL, objective_id text NOT NULL,
 metric_id text NOT NULL, value numeric NOT NULL, source_ref text NOT NULL,
 measured_at timestamptz NOT NULL, created_by text NOT NULL,
 FOREIGN KEY (tenant_id,objective_id,metric_id) REFERENCES public.evolve_metrics(tenant_id,objective_id,id)
);
CREATE TABLE IF NOT EXISTS public.evolve_optimizations (
 id text PRIMARY KEY, tenant_id text NOT NULL, objective_id text NOT NULL,
 case_id text NOT NULL, rationale text NOT NULL,
 decision text NOT NULL DEFAULT 'proposed'
 CHECK (decision IN ('proposed','approved','rejected','needs_evidence')),
 proposed_next_objective_id text, version integer NOT NULL DEFAULT 1 CHECK(version>0), created_by text NOT NULL,
 FOREIGN KEY (tenant_id,objective_id,case_id) REFERENCES public.evolve_cases(tenant_id,objective_id,id)
);
DO $evolve_rls$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['evolve_metrics','evolve_observations','evolve_optimizations']
 LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY',t);
  EXECUTE format('DROP POLICY IF EXISTS evolve_scope ON public.%I',t);
  EXECUTE format($policy$CREATE POLICY evolve_scope ON public.%I
   USING (tenant_id = nullif(current_setting('app.tenant_id', true),'')
    AND objective_id = nullif(current_setting('app.objective_id', true),''))
   WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true),'')
    AND objective_id = nullif(current_setting('app.objective_id', true),''))$policy$,t);
 END LOOP;
END $evolve_rls$;
-- RLS alone does not authorize an actor. Application must validate Auth0 membership,
-- objective access and evidence permissions before setting transaction-local context.
-- No runtime grants included: reviewed privileges are required before use.
