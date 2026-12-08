-- Optional synthetic pilot. Apply after A3 in disposable PostgreSQL, not production.
BEGIN;
-- Scope is part of the referenced key, so a receipt cannot be attached to an out-of-scope proposal.
CREATE UNIQUE INDEX IF NOT EXISTS evolve_agent_proposal_scoped_id
 ON public.evolve_agent_proposals(tenant_id,objective_id,id);
CREATE TABLE IF NOT EXISTS public.evolve_agent_quality_reports (
 tenant_id text NOT NULL, objective_id text NOT NULL, proposal_id uuid NOT NULL,
 actor_id text NOT NULL, proposal_version integer NOT NULL CHECK (proposal_version > 0),
 report jsonb NOT NULL CHECK (jsonb_typeof(report) = 'object'),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(tenant_id,objective_id,proposal_id),
 FOREIGN KEY(tenant_id,objective_id,proposal_id) REFERENCES public.evolve_agent_proposals(tenant_id,objective_id,id)
);
ALTER TABLE public.evolve_agent_quality_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evolve_agent_quality_reports FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS evolve_qr_scope ON public.evolve_agent_quality_reports;
CREATE POLICY evolve_qr_scope ON public.evolve_agent_quality_reports
 USING (tenant_id = nullif(current_setting('app.tenant_id',true),'')
  AND objective_id = nullif(current_setting('app.objective_id',true),''))
 WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id',true),'')
  AND objective_id = nullif(current_setting('app.objective_id',true),''));
DROP POLICY IF EXISTS evolve_qr_actor ON public.evolve_agent_quality_reports;
CREATE POLICY evolve_qr_actor ON public.evolve_agent_quality_reports AS RESTRICTIVE FOR INSERT
 WITH CHECK (actor_id = nullif(current_setting('app.actor_id',true),''));
COMMIT;
