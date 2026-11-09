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
-- RLS alone does not authorize an actor. Application must validate Auth0 membership,
-- objective access and evidence permissions before setting transaction-local context.
-- No runtime grants included: reviewed privileges are required before use.
