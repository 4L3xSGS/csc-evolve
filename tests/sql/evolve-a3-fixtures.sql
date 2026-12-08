-- Disposable integration database only. Never apply in production.
GRANT SELECT, INSERT ON evolve_agent_proposals TO evolve_review_runtime;
GRANT UPDATE (status,version) ON evolve_agent_proposals TO evolve_review_runtime;
