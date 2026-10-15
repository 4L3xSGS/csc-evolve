import unittest
from uuid import uuid4

from app.governance import Action, Resource, Role
from app.security_context import (
    AccessDenied, ActiveMembership, VerifiedIdentity,
    establish_principal, require_action, run_in_tenant_transaction,
)

TENANT = str(uuid4())
OTHER = str(uuid4())
IDENTITY = VerifiedIdentity("subject-1", "https://issuer.example", "evolve-api")


class FakeCursor:
    def __init__(self):
        self.statements = []

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def execute(self, statement, params):
        self.statements.append((statement, params))


class FakeTransaction:
    def __init__(self, connection):
        self.connection = connection

    def __enter__(self):
        self.connection.entered += 1

    def __exit__(self, *args):
        self.connection.exited += 1
        return False


class FakeConnection:
    def __init__(self):
        self.cursor_instance = FakeCursor()
        self.entered = 0
        self.exited = 0

    def transaction(self):
        return FakeTransaction(self)

    def cursor(self):
        return self.cursor_instance


class SecurityContextTests(unittest.TestCase):
    def lookup(self, subject, tenant):
        return ActiveMembership(tenant, subject, frozenset({Role.ANALYST}), True)

    def test_active_membership(self):
        principal = establish_principal(IDENTITY, TENANT, self.lookup)
        self.assertEqual(principal.tenant_id, TENANT)
        require_action(principal, Action.READ_PROCESS, Resource(TENANT))

    def test_missing_or_inactive_membership_denied(self):
        for lookup in (
            lambda *_: None,
            lambda subject, tenant: ActiveMembership(tenant, subject, frozenset({Role.ANALYST}), False),
            lambda subject, tenant: ActiveMembership(OTHER, subject, frozenset({Role.ADMIN}), True),
        ):
            with self.subTest(lookup=lookup), self.assertRaises(AccessDenied):
                establish_principal(IDENTITY, TENANT, lookup)

    def test_unverified_identity_fields_denied(self):
        with self.assertRaises(AccessDenied):
            establish_principal(VerifiedIdentity("subject-1", "", "evolve-api"), TENANT, self.lookup)

    def test_invalid_tenant_denied(self):
        with self.assertRaises(AccessDenied):
            establish_principal(IDENTITY, "tenant-from-browser", self.lookup)

    def test_cross_tenant_and_forbidden_action(self):
        principal = establish_principal(IDENTITY, TENANT, self.lookup)
        for action, resource in (
            (Action.READ_PROCESS, Resource(OTHER)),
            (Action.INITIATIVE_APPROVE, Resource(TENANT)),
        ):
            with self.assertRaises(AccessDenied):
                require_action(principal, action, resource)

    def test_transaction_local_context(self):
        principal = establish_principal(IDENTITY, TENANT, self.lookup)
        connection = FakeConnection()
        result = run_in_tenant_transaction(connection, principal, lambda conn: "ok")
        self.assertEqual(result, "ok")
        self.assertEqual((connection.entered, connection.exited), (1, 1))
        statements = connection.cursor_instance.statements
        self.assertEqual(len(statements), 2)
        self.assertEqual(statements[0][1], (TENANT,))
        self.assertEqual(statements[1][1], ("subject-1",))


if __name__ == "__main__":
    unittest.main()
