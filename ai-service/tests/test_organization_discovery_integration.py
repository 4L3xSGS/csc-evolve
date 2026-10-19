"""PostgreSQL RLS regression: actor can discover only own active memberships."""
import os
import unittest
from uuid import uuid4
import psycopg

@unittest.skipUnless(os.getenv("EVOLVE_TEST_DATABASE_URL") and os.getenv("EVOLVE_ALLOW_DESTRUCTIVE_TESTS") == "yes", "Disposable PostgreSQL required")
class DiscoveryRlsTests(unittest.TestCase):
    def test_actor_scoped_discovery(self):
        with psycopg.connect(os.environ["EVOLVE_TEST_DATABASE_URL"]) as conn:
            with conn.transaction():
                a,b,c = uuid4(),uuid4(),uuid4()
                for tenant,name in ((a,"Discover A"),(b,"Discover B"),(c,"Discover C")):
                    conn.execute("INSERT INTO evolve.organizations(id,legal_name) VALUES (%s,%s)",(tenant,name))
                conn.execute("INSERT INTO evolve.memberships(tenant_id,subject_id,role,active) VALUES (%s,'alice','analyst',true),(%s,'alice','analyst',false),(%s,'bob','analyst',true)",(a,b,c))
                conn.execute("CREATE ROLE evolve_ci_discover NOLOGIN NOSUPERUSER NOBYPASSRLS")
                conn.execute("GRANT USAGE ON SCHEMA evolve TO evolve_ci_discover")
                conn.execute("GRANT SELECT ON evolve.memberships,evolve.organizations TO evolve_ci_discover")
                try:
                    conn.execute("SET LOCAL ROLE evolve_ci_discover")
                    conn.execute("SELECT set_config('evolve.actor_id','alice',true)")
                    conn.execute("SELECT set_config('evolve.tenant_id','',true)")
                    rows=conn.execute("SELECT id FROM evolve.organizations ORDER BY id").fetchall()
                    self.assertEqual(rows,[(a,)])
                    memberships=conn.execute("SELECT tenant_id FROM evolve.memberships").fetchall()
                    self.assertEqual(memberships,[(a,)])
                    conn.execute("SELECT set_config('evolve.actor_id','',true)")
                    self.assertEqual(conn.execute("SELECT id FROM evolve.organizations").fetchall(),[])
                    conn.execute("RESET ROLE")
                finally:
                    conn.execute("RESET ROLE")
                    conn.execute("REVOKE SELECT ON evolve.memberships,evolve.organizations FROM evolve_ci_discover")
                    conn.execute("REVOKE USAGE ON SCHEMA evolve FROM evolve_ci_discover")
                    conn.execute("DROP ROLE IF EXISTS evolve_ci_discover")
