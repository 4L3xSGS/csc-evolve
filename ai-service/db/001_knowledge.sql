-- Run in a PostgreSQL instance with the pgvector extension installed.
CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE IF NOT EXISTS knowledge_chunks (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  source_id TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  provider TEXT CHECK (provider IN ('Deloitte','Accenture') OR provider IS NULL),
  source_url TEXT,
  published_at DATE,
  access_level TEXT NOT NULL DEFAULT 'authorized_internal'
    CHECK (access_level IN ('public','authorized_internal')),
  embedding vector(1536) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS knowledge_chunks_tenant_provider_idx ON knowledge_chunks (tenant_id, provider);
CREATE INDEX IF NOT EXISTS knowledge_chunks_embedding_hnsw_idx
  ON knowledge_chunks USING hnsw (embedding vector_cosine_ops);
-- Defense in depth: use separate DB roles and enforce tenant isolation with RLS.
-- RLS policy intentionally not defined until authenticated tenant context is available.
