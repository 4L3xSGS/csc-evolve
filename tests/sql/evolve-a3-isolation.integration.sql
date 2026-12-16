-- Disposable integration database. Fixtures and session settings roll back.
BEGIN;
INSERT INTO evolve_agent_proposals(id,tenant_id,objective_id,proposer_id,phase,proposal,evidence_refs)
VALUES ('6a8c2066-8b86-48c0-b10e-f8e6ddbcaa1a','f1-tenant-a','f1-obj-a','f1-reviewer-a','execute','{}',ARRAY['f1-ev-1']);
SET LOCAL ROLE evolve_review_runtime;
SELECT set_config('app.actor_id','f1-reviewer-a',true),
       set_config('app.tenant_id','f1-tenant-a',true),
       set_config('app.objective_id','f1-obj-a',true);
DO $$ BEGIN
  IF (SELECT count(*) FROM evolve_agent_proposals WHERE id='6a8c2066-8b86-48c0-b10e-f8e6ddbcaa1a') <> 1 THEN
    RAISE EXCEPTION 'authorized A3 proposal unavailable';
  END IF;
  IF has_table_privilege(current_user,'public.evolve_audit','UPDATE') OR
     has_table_privilege(current_user,'public.evolve_audit','DELETE') OR
     has_table_privilege(current_user,'public.evolve_audit','TRUNCATE') THEN
    RAISE EXCEPTION 'runtime must not modify or delete A3 audit history';
  END IF;
END $$;
SELECT set_config('app.objective_id','another-objective',true);
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM evolve_agent_proposals WHERE id='6a8c2066-8b86-48c0-b10e-f8e6ddbcaa1a') THEN
    RAISE EXCEPTION 'another objective can see A3 proposal';
  END IF;
END $$;
SELECT set_config('app.tenant_id','f1-tenant-b',true),
       set_config('app.actor_id','f1-reviewer-b',true),
       set_config('app.objective_id','f1-obj-a',true);
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM evolve_agent_proposals WHERE id='6a8c2066-8b86-48c0-b10e-f8e6ddbcaa1a') THEN
    RAISE EXCEPTION 'another tenant can see A3 proposal';
  END IF;
END $$;
ROLLBACK;
