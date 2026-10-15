"""Offline structural checks; NOT a substitute for PostgreSQL integration tests."""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
CORE = (ROOT / "migrations" / "001_core_foundation.sql").read_text()
AUDIT = (ROOT / "migrations" / "002_audit_guards.sql").read_text()
TABLES = ("organizations", "memberships", "units", "processes", "documents",
          "indicators", "measurements", "assessments", "gaps", "initiatives", "audit_events")

class FoundationContract(unittest.TestCase):
    def test_tables_defined(self):
        for table in TABLES:
            self.assertIn(f"CREATE TABLE evolve.{table}", CORE)
    def test_rls_forced_on_all_tables(self):
        self.assertIn("ENABLE ROW LEVEL SECURITY", CORE)
        self.assertIn("FORCE ROW LEVEL SECURITY", CORE)
        for table in TABLES:
            self.assertIn(f"'{table}'", CORE)
    def test_tenant_scoped_references(self):
        for target in ("units", "processes", "documents", "indicators", "assessments", "gaps"):
            self.assertIn(f"REFERENCES evolve.{target}(tenant_id,id)", CORE)
    def test_no_runtime_grants(self):
        self.assertNotIn("GRANT ALL", CORE)
        self.assertNotIn("TO PUBLIC;", CORE)
    def test_audit_is_append_only(self):
        self.assertIn("TG_OP <> 'INSERT'", AUDIT)
        self.assertIn("Actor mismatch", AUDIT)
    def test_roles_and_approval_fields(self):
        for role in ("admin", "process_manager", "analyst", "approver", "executor", "executive_reader"):
            self.assertIn(f"'{role}'", CORE)
        self.assertIn("approved_by text", CORE)

if __name__ == "__main__":
    unittest.main()
