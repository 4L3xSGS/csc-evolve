-- Disposable fixture only. The API cannot modify or delete plans after writing them.
GRANT SELECT, INSERT ON public.evolve_agent_implementation_plans TO evolve_review_runtime;
