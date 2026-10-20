-- Apply as the database migration role; application role must not bypass RLS.
CREATE TABLE IF NOT EXISTS evolve_library_documents (
 tenant_id text NOT NULL,
 id text NOT NULL,
 title text NOT NULL CHECK (length(title) BETWEEN 1 AND 240),
 description text NOT NULL DEFAULT '' CHECK (length(description) <= 4000),
 category text NOT NULL CHECK (category IN ('metodologia','processos','governanca','melhoria')),
 classification text NOT NULL CHECK (classification IN ('internal','confidential')),
 owner_id text NOT NULL,
 current_version integer NOT NULL DEFAULT 1 CHECK (current_version >= 1),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (tenant_id,id)
);
CREATE TABLE IF NOT EXISTS evolve_library_versions (
 tenant_id text NOT NULL, document_id text NOT NULL, version integer NOT NULL CHECK (version >= 1),
 storage_key text NOT NULL, checksum_sha256 text NOT NULL CHECK (checksum_sha256 ~ '^[a-f0-9]{64}$'),
 mime_type text NOT NULL CHECK (mime_type IN ('application/pdf','text/plain')),
 size_bytes bigint NOT NULL CHECK (size_bytes BETWEEN 1 AND 10485760),
 created_by text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (tenant_id,document_id,version),
 FOREIGN KEY (tenant_id,document_id) REFERENCES evolve_library_documents(tenant_id,id) ON DELETE RESTRICT
);
CREATE TABLE IF NOT EXISTS evolve_library_audit (
 tenant_id text NOT NULL, id text NOT NULL, document_id text NOT NULL,
 actor_id text NOT NULL, action text NOT NULL CHECK (action IN ('created','version_added','metadata_updated','accessed')),
 recorded_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (tenant_id,id)
);
CREATE INDEX IF NOT EXISTS evolve_library_documents_search_idx ON evolve_library_documents(tenant_id,category,updated_at DESC);
CREATE INDEX IF NOT EXISTS evolve_library_audit_document_idx ON evolve_library_audit(tenant_id,document_id,recorded_at DESC);
ALTER TABLE evolve_library_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE evolve_library_documents FORCE ROW LEVEL SECURITY;
ALTER TABLE evolve_library_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE evolve_library_versions FORCE ROW LEVEL SECURITY;
ALTER TABLE evolve_library_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE evolve_library_audit FORCE ROW LEVEL SECURITY;
CREATE POLICY library_documents_tenant ON evolve_library_documents USING (tenant_id = current_setting('app.tenant_id',true)) WITH CHECK (tenant_id = current_setting('app.tenant_id',true));
CREATE POLICY library_versions_tenant ON evolve_library_versions USING (tenant_id = current_setting('app.tenant_id',true)) WITH CHECK (tenant_id = current_setting('app.tenant_id',true));
CREATE POLICY library_audit_tenant ON evolve_library_audit USING (tenant_id = current_setting('app.tenant_id',true)) WITH CHECK (tenant_id = current_setting('app.tenant_id',true));
