-- A3: apply only to an isolated or approved staging database, after F1/F3-F6.
-- The owner runs this migration; the runtime role must not own these tables.
BEGIN;
CREATE TABLE IF NOT EXISTS public.evolve_agent_proposals (
 id uuid PRIMARY KEY,
 tenant_id text NOT NULL,
 objective_id text NOT NULL,
 proposer_id text NOT NULL,
 phase text NOT NULL CHECK (phase IN ('assess','execute','monitor','optimize')),
 proposal jsonb NOT NULL,
 evidence_refs text[] NOT NULL CHECK (cardinality(evidence_refs) BETWEEN 1 AND 50),
 status text NOT NULL DEFAULT 'awaiting_human_review' CHECK
   (status IN ('awaiting_human_review','approved','rejected','needs_evidence')),
 version integer NOT NULL DEFAULT 1 CHECK (version > 0),
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.evolve_agent_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evolve_agent_proposals FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS evolve_agent_proposal_scope ON public.evolve_agent_proposals;
CREATE POLICY evolve_agent_proposal_scope ON public.evolve_agent_proposals
 USING (tenant_id = nullif(current_setting('app.tenant_id', true),'')
  AND objective_id = nullif(current_setting('app.objective_id', true),''))
 WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true),'')
  AND objective_id = nullif(current_setting('app.objective_id', true),''));
DROP POLICY IF EXISTS evolve_agent_proposal_actor ON public.evolve_agent_proposals;
CREATE POLICY evolve_agent_proposal_actor ON public.evolve_agent_proposals
 AS RESTRICTIVE FOR INSERT
 WITH CHECK (proposer_id = nullif(current_setting('app.actor_id', true),''));
COMMIT;
-- Reviewed runtime grants: SELECT, INSERT and UPDATE(status,version) on this table,
-- INSERT on evolve_audit, and existing read-only F1 grants. Never grant DELETE.
