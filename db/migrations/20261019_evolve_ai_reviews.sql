CREATE TABLE IF NOT EXISTS evolve_ai_reviews (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  proposer_id TEXT NOT NULL,
  record JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tenant_id, id)
);
CREATE INDEX IF NOT EXISTS evolve_ai_reviews_tenant_created_idx ON evolve_ai_reviews (tenant_id, created_at);
ALTER TABLE evolve_ai_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE evolve_ai_reviews FORCE ROW LEVEL SECURITY;
CREATE POLICY evolve_ai_reviews_tenant ON evolve_ai_reviews
  USING (tenant_id = current_setting('app.tenant_id', true))
  WITH CHECK (tenant_id = current_setting('app.tenant_id', true));
