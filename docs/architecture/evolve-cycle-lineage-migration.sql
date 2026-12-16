-- PostgreSQL 16. Apply after evolve-f3-f6-migration.sql, as schema owner.
-- Keep historic records unlinked. A title or a similar date cannot establish provenance.
BEGIN;
CREATE UNIQUE INDEX evolve_observation_scope ON public.evolve_observations(tenant_id,objective_id,id);
CREATE UNIQUE INDEX evolve_optimization_scope ON public.evolve_optimizations(tenant_id,objective_id,id);
ALTER TABLE public.evolve_optimizations ADD COLUMN observation_id text,
  ADD FOREIGN KEY(tenant_id,objective_id,observation_id)
  REFERENCES public.evolve_observations(tenant_id,objective_id,id);
ALTER TABLE public.evolve_cases ADD COLUMN source_optimization_id text,
  ADD FOREIGN KEY(tenant_id,objective_id,source_optimization_id)
  REFERENCES public.evolve_optimizations(tenant_id,objective_id,id);
CREATE INDEX evolve_case_origin ON public.evolve_cases(tenant_id,objective_id,source_optimization_id)
  WHERE source_optimization_id IS NOT NULL;

-- Always evaluate RLS and privileges as the authenticated runtime role.
CREATE VIEW public.evolve_active_measurements WITH (security_invoker=true) AS
 SELECT m.tenant_id,m.objective_id,m.case_id,m.id AS metric_id,m.name,m.unit,m.direction,m.target,m.baseline,
   o.id AS observation_id,o.value,o.measured_at,o.source_ref,o.value-m.target AS delta,
   CASE m.direction WHEN 'increase' THEN o.value>=m.target ELSE o.value<=m.target END AS target_met
 FROM public.evolve_observations o
 JOIN public.evolve_metrics m ON m.tenant_id=o.tenant_id AND m.objective_id=o.objective_id AND m.id=o.metric_id
 JOIN public.evolve_cases c ON c.tenant_id=m.tenant_id AND c.objective_id=m.objective_id AND c.id=m.case_id
 JOIN public.f1_assess_objective_evidence f ON f.tenant_id=o.tenant_id AND f.objective_id=o.objective_id
   AND f.evidence_ref=o.source_ref AND f.active
 WHERE c.phase='assess' AND c.status='approved'
   AND EXISTS (SELECT 1 FROM public.f1_assess_objective_reviewers r WHERE r.tenant_id=m.tenant_id
     AND r.objective_id=m.objective_id AND r.reviewer_id=nullif(current_setting('app.actor_id',true),'') AND r.active);
-- Grant only SELECT on this view to the restricted runtime as part of the environment's reviewed grants.
COMMIT;
