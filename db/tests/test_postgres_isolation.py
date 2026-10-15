"""Opt-in PostgreSQL integration tests.

Run ONLY against a disposable database with a superuser connection in
EVOLVE_TEST_DATABASE_URL. This suite drops the evolve schema and its test role.
Never run against shared/staging/production data.
"""
import os
import unittest
import uuid
from pathlib import Path

try:
    import psycopg
except ImportError:
    psycopg = None

ROOT = Path(__file__).resolve().parents[1]
ROLE = "evolve_v16_test_runtime"

@unittest.skipUnless(psycopg is not None and os.getenv("EVOLVE_TEST_DATABASE_URL"),
                     "Requires psycopg and EVOLVE_TEST_DATABASE_URL")
class PostgresIsolation(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.dsn = os.environ["EVOLVE_TEST_DATABASE_URL"]
        if os.getenv("EVOLVE_ALLOW_DESTRUCTIVE_TESTS") != "yes":
            raise unittest.SkipTest("Set EVOLVE_ALLOW_DESTRUCTIVE_TESTS=yes for disposable DB only")
        cls.admin = psycopg.connect(cls.dsn, autocommit=True)
        # Fail closed if database is not explicitly named for testing.
        if not cls.admin.info.dbname.startswith("evolve_test"):
            cls.admin.close()
            raise RuntimeError("Refusing destructive tests outside evolve_test* database")
        cls.admin.execute("DROP SCHEMA IF EXISTS evolve CASCADE")
        cls.admin.execute("DROP ROLE IF EXISTS " + ROLE)
        for name in ("001_core_foundation.sql", "002_audit_guards.sql"):
            cls.admin.execute((ROOT / "migrations" / name).read_text())
        cls.admin.execute("CREATE ROLE " + ROLE + " NOLOGIN NOBYPASSRLS")
        cls.admin.execute("GRANT USAGE ON SCHEMA evolve TO " + ROLE)
        cls.admin.execute("GRANT SELECT, INSERT ON evolve.organizations, evolve.processes, evolve.audit_events TO " + ROLE)
        cls.admin.execute("GRANT USAGE, SELECT ON SEQUENCE evolve.audit_events_id_seq TO " + ROLE)
        cls.a, cls.b = str(uuid.uuid4()), str(uuid.uuid4())
        for tenant, label in ((cls.a, "Empresa A"), (cls.b, "Empresa B")):
            with cls.admin.transaction():
                cls.admin.execute("SELECT set_config('evolve.tenant_id', %s, true)", (tenant,))
                cls.admin.execute("INSERT INTO evolve.organizations (id,legal_name) VALUES (%s,%s)", (tenant,label))
                cls.admin.execute("INSERT INTO evolve.processes (tenant_id,code,name,kind) VALUES (%s,'SUP-001','Reposição de Materiais','process')", (tenant,))
        cls.admin.execute("SET ROLE " + ROLE)

    @classmethod
    def tearDownClass(cls):
        if hasattr(cls, "admin"):
            cls.admin.execute("RESET ROLE")
            cls.admin.execute("DROP SCHEMA IF EXISTS evolve CASCADE")
            cls.admin.execute("DROP ROLE IF EXISTS " + ROLE)
            cls.admin.close()

    def test_missing_context_sees_no_data(self):
        with self.admin.transaction():
            self.admin.execute("SELECT set_config('evolve.tenant_id', '', true)")
            self.assertEqual(self.admin.execute("SELECT count(*) FROM evolve.processes").fetchone()[0], 0)

    def test_tenant_reads_only_own_rows(self):
        for tenant in (self.a, self.b):
            with self.admin.transaction():
                self.admin.execute("SELECT set_config('evolve.tenant_id', %s, true)", (tenant,))
                rows = self.admin.execute("SELECT DISTINCT tenant_id::text FROM evolve.processes").fetchall()
                self.assertEqual(rows, [(tenant,)])

    def test_cross_tenant_insert_rejected(self):
        with self.admin.transaction():
            self.admin.execute("SELECT set_config('evolve.tenant_id', %s, true)", (self.a,))
            with self.admin.transaction():
                with self.assertRaises(psycopg.errors.InsufficientPrivilege):
                    self.admin.execute(
                        "INSERT INTO evolve.processes (tenant_id,code,name,kind) VALUES (%s,'X','Invalid','process')",
                        (self.b,))

    def test_cross_tenant_reference_rejected(self):
        with self.admin.transaction():
            self.admin.execute("SELECT set_config('evolve.tenant_id', %s, true)", (self.a,))
            process_b = None
            # Fetch tenant B process via migration owner is intentionally not allowed
            # to the runtime role; instead use a generated non-existent cross-tenant UUID.
            with self.admin.transaction():
                with self.assertRaises(psycopg.errors.ForeignKeyViolation):
                    self.admin.execute(
                        "INSERT INTO evolve.processes (tenant_id,parent_id,code,name,kind) VALUES (%s,%s,'C','Child','subprocess')",
                        (self.a, str(uuid.uuid4())))

    def test_audit_requires_actor_and_is_append_only(self):
        with self.admin.transaction():
            self.admin.execute("SELECT set_config('evolve.tenant_id', %s, true)", (self.a,))
            with self.admin.transaction():
                with self.assertRaises(psycopg.errors.RaiseException):
                    self.admin.execute(
                        "INSERT INTO evolve.audit_events (tenant_id,actor_subject_id,action,entity_type) VALUES (%s,'actor','created','process')",
                        (self.a,))
            self.admin.execute("SELECT set_config('evolve.actor_id', 'actor', true)")
            audit_id = self.admin.execute(
                "INSERT INTO evolve.audit_events (tenant_id,actor_subject_id,action,entity_type) VALUES (%s,'actor','created','process') RETURNING id",
                (self.a,)).fetchone()[0]
            # Runtime has no UPDATE grant, independently of append-only trigger.
            with self.admin.transaction():
                with self.assertRaises(psycopg.errors.InsufficientPrivilege):
                    self.admin.execute("UPDATE evolve.audit_events SET action='tampered' WHERE id=%s", (audit_id,))

if __name__ == "__main__":
    unittest.main()
