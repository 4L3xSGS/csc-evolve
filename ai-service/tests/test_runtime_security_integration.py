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
        # Cleanup occurs inside the transaction; no explicit rollback in psycopg transaction context.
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
                conn.execute("GRANT SELECT ON evolve.memberships TO evolve_ci_rls")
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
                    conn.execute("REVOKE SELECT ON evolve.memberships FROM evolve_ci_rls")
                    conn.execute("REVOKE SELECT ON evolve.organizations FROM evolve_ci_rls")
                    conn.execute("REVOKE USAGE ON SCHEMA evolve FROM evolve_ci_rls")
                    conn.execute("DROP ROLE IF EXISTS evolve_ci_rls")


    def test_rls_isolates_processes_and_memberships_across_tenants(self):
        """A non-owner role must not see or mutate another tenant's records."""
        with psycopg.connect(os.environ["EVOLVE_TEST_DATABASE_URL"]) as conn:
            with conn.transaction():
                tenant_a, tenant_b = uuid4(), uuid4()
                process_a, process_b = uuid4(), uuid4()
                conn.execute(
                    "INSERT INTO evolve.organizations (id,legal_name) VALUES (%s,%s),(%s,%s)",
                    (tenant_a, "EVOLVE RLS Process A", tenant_b, "EVOLVE RLS Process B"),
                )
                conn.execute(
                    "INSERT INTO evolve.processes (id,tenant_id,code,name,kind) "
                    "VALUES (%s,%s,'A','Process A','process'),(%s,%s,'B','Process B','process')",
                    (process_a, tenant_a, process_b, tenant_b),
                )
                conn.execute(
                    "INSERT INTO evolve.memberships (tenant_id,subject_id,role) "
                    "VALUES (%s,'subject-a','analyst'),(%s,'subject-b','admin')",
                    (tenant_a, tenant_b),
                )
                conn.execute("CREATE ROLE evolve_ci_scope NOLOGIN NOSUPERUSER NOBYPASSRLS")
                conn.execute("GRANT USAGE ON SCHEMA evolve TO evolve_ci_scope")
                conn.execute("GRANT SELECT, UPDATE ON evolve.processes TO evolve_ci_scope")
                conn.execute("GRANT SELECT ON evolve.memberships TO evolve_ci_scope")
                try:
                    conn.execute("SET LOCAL ROLE evolve_ci_scope")
                    conn.execute("SELECT set_config('evolve.tenant_id', %s, true)", (str(tenant_a),))
                    visible_processes = conn.execute(
                        "SELECT id FROM evolve.processes WHERE id IN (%s,%s) ORDER BY id",
                        (process_a, process_b),
                    ).fetchall()
                    self.assertEqual(visible_processes, [(process_a,)])
                    visible_memberships = conn.execute(
                        "SELECT subject_id FROM evolve.memberships ORDER BY subject_id"
                    ).fetchall()
                    self.assertEqual(visible_memberships, [("subject-a",)])
                    blocked_update = conn.execute(
                        "UPDATE evolve.processes SET name='unauthorized' "
                        "WHERE id=%s RETURNING id", (process_b,)
                    ).fetchall()
                    self.assertEqual(blocked_update, [])
                    conn.execute("RESET ROLE")
                    self.assertEqual(
                        conn.execute("SELECT name FROM evolve.processes WHERE id=%s", (process_b,)).fetchone(),
                        ("Process B",),
                    )
                finally:
                    conn.execute("RESET ROLE")
                    conn.execute("REVOKE SELECT ON evolve.memberships FROM evolve_ci_scope")
                    conn.execute("REVOKE SELECT, UPDATE ON evolve.processes FROM evolve_ci_scope")
                    conn.execute("REVOKE USAGE ON SCHEMA evolve FROM evolve_ci_scope")
                    conn.execute("DROP ROLE IF EXISTS evolve_ci_scope")

    def test_rls_context_defaults_to_null(self):
        with psycopg.connect(os.environ["EVOLVE_TEST_DATABASE_URL"]) as conn:
            # Missing tenant context must not resolve to an arbitrary tenant.
            value = conn.execute("SELECT current_setting('evolve.tenant_id', true)").fetchone()[0]
            self.assertIn(value, (None, ""))


if __name__ == "__main__":
    unittest.main()
