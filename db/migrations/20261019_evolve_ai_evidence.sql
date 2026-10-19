CREATE TABLE IF NOT EXISTS evolve_ai_evidence (
 tenant_id text NOT NULL, id text NOT NULL, source text NOT NULL,
 content text NOT NULL CHECK (length(content) <= 10000),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (tenant_id,id)
);
ALTER TABLE evolve_ai_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE evolve_ai_evidence FORCE ROW LEVEL SECURITY;
CREATE POLICY evolve_ai_evidence_tenant ON evolve_ai_evidence
 USING (tenant_id = current_setting('app.tenant_id',true))
 WITH CHECK (tenant_id = current_setting('app.tenant_id',true));
