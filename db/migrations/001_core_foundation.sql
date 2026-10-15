-- EVOLVE v1.6 | PostgreSQL 15+ | Execute as migration owner, NOT runtime role.
-- Do not grant runtime role table ownership, BYPASSRLS, CREATE or arbitrary SQL.
BEGIN;
CREATE SCHEMA IF NOT EXISTS evolve;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE FUNCTION evolve.current_tenant() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('evolve.tenant_id', true), '')::uuid
$$;
CREATE FUNCTION evolve.current_actor() RETURNS text LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('evolve.actor_id', true), '')
$$;
-- Tenant and actor session settings are trusted ONLY when set by a backend
-- that authenticates identity and disallows user-supplied SQL and tenant IDs.

CREATE TABLE evolve.organizations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 legal_name text NOT NULL CHECK (length(trim(legal_name)) BETWEEN 2 AND 200),
 sector text NOT NULL DEFAULT 'Outro',
 strategic_objective text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE evolve.memberships (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id uuid NOT NULL REFERENCES evolve.organizations(id),
 subject_id text NOT NULL CHECK (length(trim(subject_id)) > 0),
 role text NOT NULL CHECK (role IN ('admin','process_manager','analyst','approver','executor','executive_reader')),
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(tenant_id,subject_id,role),
 UNIQUE(tenant_id,id)
);
CREATE TABLE evolve.units (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id uuid NOT NULL REFERENCES evolve.organizations(id),
 parent_id uuid,
 name text NOT NULL CHECK (length(trim(name)) > 0),
 manager_subject_id text,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(tenant_id,id),
 UNIQUE(tenant_id,name),
 FOREIGN KEY(tenant_id,parent_id) REFERENCES evolve.units(tenant_id,id)
);
CREATE TABLE evolve.processes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id uuid NOT NULL REFERENCES evolve.organizations(id),
 unit_id uuid,
 parent_id uuid,
 code text NOT NULL CHECK (length(trim(code)) > 0),
 name text NOT NULL CHECK (length(trim(name)) > 0),
 kind text NOT NULL CHECK (kind IN ('macroprocess','process','subprocess')),
 owner_subject_id text,
 objective text NOT NULL DEFAULT '',
 status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','mapped','assessing','transforming','monitored','archived')),
 version integer NOT NULL DEFAULT 1 CHECK (version > 0),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(tenant_id,id),
 UNIQUE(tenant_id,code),
 FOREIGN KEY(tenant_id,unit_id) REFERENCES evolve.units(tenant_id,id),
 FOREIGN KEY(tenant_id,parent_id) REFERENCES evolve.processes(tenant_id,id)
);
CREATE TABLE evolve.documents (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id uuid NOT NULL REFERENCES evolve.organizations(id),
 process_id uuid NOT NULL,
 title text NOT NULL CHECK (length(trim(title)) > 0),
 storage_key text NOT NULL,
 mime_type text NOT NULL,
 source_url text,
 classification text NOT NULL DEFAULT 'internal' CHECK (classification IN ('public','internal','confidential','restricted')),
 version integer NOT NULL DEFAULT 1 CHECK (version > 0),
 uploaded_by text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(tenant_id,id),
 FOREIGN KEY(tenant_id,process_id) REFERENCES evolve.processes(tenant_id,id)
);
CREATE TABLE evolve.indicators (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id uuid NOT NULL REFERENCES evolve.organizations(id),
 process_id uuid NOT NULL,
 name text NOT NULL CHECK (length(trim(name)) > 0),
 formula text NOT NULL DEFAULT '',
 unit text NOT NULL DEFAULT '',
 direction text NOT NULL DEFAULT 'lower' CHECK (direction IN ('higher','lower','target')),
 baseline numeric,
 target numeric,
 owner_subject_id text,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(tenant_id,id),
 FOREIGN KEY(tenant_id,process_id) REFERENCES evolve.processes(tenant_id,id)
);
CREATE TABLE evolve.measurements (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id uuid NOT NULL REFERENCES evolve.organizations(id),
 indicator_id uuid NOT NULL,
 period_start date NOT NULL,
 value numeric NOT NULL,
 source_document_id uuid,
 recorded_by text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(tenant_id,id),
 FOREIGN KEY(tenant_id,indicator_id) REFERENCES evolve.indicators(tenant_id,id),
 FOREIGN KEY(tenant_id,source_document_id) REFERENCES evolve.documents(tenant_id,id)
);
CREATE TABLE evolve.assessments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id uuid NOT NULL REFERENCES evolve.organizations(id),
 process_id uuid NOT NULL,
 state text NOT NULL DEFAULT 'draft' CHECK (state IN ('draft','review','approved','rejected')),
 summary text NOT NULL DEFAULT '',
 approved_by text,
 approved_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(tenant_id,id),
 FOREIGN KEY(tenant_id,process_id) REFERENCES evolve.processes(tenant_id,id),
 CHECK ((approved_by IS NULL AND approved_at IS NULL) OR (approved_by IS NOT NULL AND approved_at IS NOT NULL))
);
CREATE TABLE evolve.gaps (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id uuid NOT NULL REFERENCES evolve.organizations(id),
 assessment_id uuid NOT NULL,
 description text NOT NULL CHECK (length(trim(description)) > 0),
 impact text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(tenant_id,id),
 FOREIGN KEY(tenant_id,assessment_id) REFERENCES evolve.assessments(tenant_id,id)
);
CREATE TABLE evolve.initiatives (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id uuid NOT NULL REFERENCES evolve.organizations(id),
 process_id uuid NOT NULL,
 source_gap_id uuid,
 title text NOT NULL CHECK (length(trim(title)) > 0),
 status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed','approved','in_progress','completed','cancelled')),
 owner_subject_id text,
 expected_benefit numeric,
 realized_benefit numeric,
 approved_by text,
 approved_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(tenant_id,id),
 FOREIGN KEY(tenant_id,process_id) REFERENCES evolve.processes(tenant_id,id),
 FOREIGN KEY(tenant_id,source_gap_id) REFERENCES evolve.gaps(tenant_id,id),
 CHECK ((approved_by IS NULL AND approved_at IS NULL) OR (approved_by IS NOT NULL AND approved_at IS NOT NULL))
);
CREATE TABLE evolve.audit_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 tenant_id uuid NOT NULL REFERENCES evolve.organizations(id),
 actor_subject_id text NOT NULL,
 action text NOT NULL,
 entity_type text NOT NULL,
 entity_id uuid,
 metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
 occurred_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(tenant_id,id)
);

CREATE INDEX processes_tenant_unit_idx ON evolve.processes(tenant_id,unit_id);
CREATE INDEX documents_tenant_process_idx ON evolve.documents(tenant_id,process_id);
CREATE INDEX indicators_tenant_process_idx ON evolve.indicators(tenant_id,process_id);
CREATE INDEX measurements_tenant_indicator_idx ON evolve.measurements(tenant_id,indicator_id,period_start);
CREATE INDEX assessments_tenant_process_idx ON evolve.assessments(tenant_id,process_id);
CREATE INDEX initiatives_tenant_process_idx ON evolve.initiatives(tenant_id,process_id);
CREATE INDEX audit_tenant_time_idx ON evolve.audit_events(tenant_id,occurred_at DESC);

-- Defense in depth: enforce tenant isolation for ALL data tables.
-- Organizations are also tenant-scoped; no unrestricted directory access.
DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['organizations','memberships','units','processes','documents','indicators','measurements','assessments','gaps','initiatives','audit_events']
 LOOP
   EXECUTE format('ALTER TABLE evolve.%I ENABLE ROW LEVEL SECURITY',t);
   EXECUTE format('ALTER TABLE evolve.%I FORCE ROW LEVEL SECURITY',t);
   IF t = 'organizations' THEN
     EXECUTE 'CREATE POLICY tenant_boundary ON evolve.organizations USING (id = evolve.current_tenant()) WITH CHECK (id = evolve.current_tenant())';
   ELSE
     EXECUTE format('CREATE POLICY tenant_boundary ON evolve.%I USING (tenant_id = evolve.current_tenant()) WITH CHECK (tenant_id = evolve.current_tenant())',t);
   END IF;
 END LOOP;
END $$;

-- No grants to PUBLIC or application roles in this migration.
-- A separate provisioning step must grant minimal DML privileges to a
-- non-owner, non-BYPASSRLS runtime role after authentication is implemented.
COMMIT;
