-- Disposable database only. Reports are append-only for the non-owner API role.
GRANT SELECT, INSERT ON public.evolve_agent_quality_reports TO evolve_review_runtime;
