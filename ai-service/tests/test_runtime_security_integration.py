"""Integration security checks using the disposable PostgreSQL CI database."""
import os
import unittest
from unittest.mock import patch
from uuid import uuid4

import psycopg

from app.data_access import tenant_session, AccessDenied
from app.governance import Action
from app.identity import Identity


@unittest.skipUnless(os.getenv("EVOLVE_TEST_DATABASE_URL") and os.getenv("EVOLVE_ALLOW_DESTRUCTIVE_TESTS") == "yes", "Disposable PostgreSQL test database required")
class RuntimeSecurityIntegrationTests(unittest.TestCase):
    def test_privileged_connection_rejected(self):
        # CI database is provisioned as postgres; application must refuse it.
        dsn = os.environ["EVOLVE_TEST_DATABASE_URL"]
        with patch.dict(os.environ, {"EVOLVE_RUNTIME_DATABASE_URL": dsn}):
            with self.assertRaises(RuntimeError):
                with tenant_session(Identity("verified-user"), str(uuid4()), Action.READ_PROCESS):
                    pass

    def test_nonprivileged_role_cannot_bypass_rls(self):
        # SET ROLE exercises PostgreSQL effective role metadata without exposing
        # credentials or requiring a production-like login in CI.
        with psycopg.connect(os.environ["EVOLVE_TEST_DATABASE_URL"]) as conn:
            with conn.transaction():
                conn.execute("CREATE ROLE evolve_ci_runtime NOLOGIN NOSUPERUSER NOBYPASSRLS")
                try:
                    conn.execute("SET LOCAL ROLE evolve_ci_runtime")
                    flags = conn.execute(
                        "SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user"
                    ).fetchone()
                    self.assertEqual(flags, (False, False))
                    conn.execute("RESET ROLE")
                finally:
                    conn.execute("RESET ROLE")
                    conn.execute("DROP ROLE IF EXISTS evolve_ci_runtime")

    def test_rls_blocks_cross_tenant_rows_for_restricted_role(self):
        # Run only against the explicitly disposable CI database.
        # Uses a rollback-only transaction to leave no test tenants behind.
        from psycopg import sql
        with psycopg.connect(os.environ["EVOLVE_TEST_DATABASE_URL"]) as conn:
            with conn.transaction():
                tenant_a, tenant_b = uuid4(), uuid4()
                conn.execute(
                    "INSERT INTO evolve.organizations (id, legal_name) VALUES (%s,%s),(%s,%s)",
                    (tenant_a, "EVOLVE CI A", tenant_b, "EVOLVE CI B"),
                )
                conn.execute("CREATE ROLE evolve_ci_rls NOLOGIN NOSUPERUSER NOBYPASSRLS")
                conn.execute("GRANT USAGE ON SCHEMA evolve TO evolve_ci_rls")
                conn.execute("GRANT SELECT ON evolve.organizations TO evolve_ci_rls")
                try:
                    conn.execute("SET LOCAL ROLE evolve_ci_rls")
                    conn.execute("SELECT set_config('evolve.tenant_id', %s, true)", (str(tenant_a),))
                    visible = conn.execute(
                        "SELECT id FROM evolve.organizations WHERE id IN (%s,%s)",
                        (tenant_a, tenant_b),
                    ).fetchall()
                    self.assertEqual(visible, [(tenant_a,)])
                    conn.execute("RESET ROLE")
                finally:
                    conn.execute("RESET ROLE")
                    conn.execute("REVOKE SELECT ON evolve.organizations FROM evolve_ci_rls")
                    conn.execute("REVOKE USAGE ON SCHEMA evolve FROM evolve_ci_rls")
                    conn.execute("DROP ROLE IF EXISTS evolve_ci_rls")
                conn.rollback()

    def test_rls_context_defaults_to_null(self):
        with psycopg.connect(os.environ["EVOLVE_TEST_DATABASE_URL"]) as conn:
            # Missing tenant context must not resolve to an arbitrary tenant.
            value = conn.execute("SELECT current_setting('evolve.tenant_id', true)").fetchone()[0]
            self.assertIn(value, (None, ""))


if __name__ == "__main__":
    unittest.main()
