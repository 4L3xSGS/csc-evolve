import unittest
from uuid import uuid4
from app.identity import Identity
from app.governance import Action, Resource, Role
from app.runtime_authorization import AccessDenied, establish_principal, require_permission


class RuntimeAuthorizationTests(unittest.TestCase):
    def setUp(self):
        self.tenant = str(uuid4())
        self.other = str(uuid4())
        self.identity = Identity("verified-subject")

    def test_active_membership_grants_authorized_read(self):
        principal = establish_principal(self.identity, self.tenant, [("analyst",)])
        self.assertEqual(principal.roles, frozenset({Role.ANALYST}))
        require_permission(principal, Action.READ_PROCESS, Resource(self.tenant))

    def test_missing_membership_denied(self):
        with self.assertRaises(AccessDenied):
            establish_principal(self.identity, self.tenant, [])

    def test_invalid_role_denied(self):
        with self.assertRaises(AccessDenied):
            establish_principal(self.identity, self.tenant, [("untrusted-admin",)])

    def test_invalid_tenant_denied(self):
        with self.assertRaises(AccessDenied):
            establish_principal(self.identity, "browser-tenant", [("admin",)])

    def test_cross_tenant_denied(self):
        principal = establish_principal(self.identity, self.tenant, [("admin",)])
        with self.assertRaises(AccessDenied):
            require_permission(principal, Action.READ_PROCESS, Resource(self.other))

    def test_analyst_cannot_approve(self):
        principal = establish_principal(self.identity, self.tenant, [("analyst",)])
        with self.assertRaises(AccessDenied):
            require_permission(principal, Action.INITIATIVE_APPROVE, Resource(self.tenant))


if __name__ == "__main__":
    unittest.main()
