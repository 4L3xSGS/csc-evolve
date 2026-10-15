import unittest
from app.governance import Action, Principal, Resource, Role, authorize

TENANT_A = "tenant-a"
TENANT_B = "tenant-b"

def user(role, tenant=TENANT_A, subject="u1", active=True):
    return Principal(subject, tenant, frozenset({role}), active)

class GovernancePolicyTests(unittest.TestCase):
    def test_cross_tenant_denied_for_all_roles_and_actions(self):
        for role in Role:
            for action in Action:
                with self.subTest(role=role, action=action):
                    self.assertFalse(authorize(user(role), action, Resource(TENANT_B)))

    def test_inactive_denied(self):
        self.assertFalse(authorize(user(Role.ADMIN, active=False), Action.MANAGE_MEMBERS, Resource(TENANT_A)))

    def test_executive_is_read_only(self):
        executive = user(Role.EXECUTIVE_READER)
        self.assertTrue(authorize(executive, Action.READ_PROCESS, Resource(TENANT_A)))
        for action in (Action.EDIT_PROCESS, Action.WRITE_MEASUREMENT, Action.INITIATIVE_APPROVE):
            self.assertFalse(authorize(executive, action, Resource(TENANT_A)))

    def test_analyst_cannot_approve(self):
        self.assertFalse(authorize(user(Role.ANALYST), Action.ASSESS_APPROVE, Resource(TENANT_A)))

    def test_approver_cannot_self_approve(self):
        approver = user(Role.APPROVER)
        self.assertFalse(authorize(approver, Action.INITIATIVE_APPROVE, Resource(TENANT_A, owner_subject_id="u1")))
        self.assertTrue(authorize(approver, Action.INITIATIVE_APPROVE, Resource(TENANT_A, owner_subject_id="u2")))

    def test_document_classification(self):
        resource = Resource(TENANT_A, classification="restricted")
        self.assertFalse(authorize(user(Role.EXECUTIVE_READER), Action.READ_DOCUMENT, resource))
        self.assertTrue(authorize(user(Role.ADMIN), Action.READ_DOCUMENT, resource))

    def test_unknown_classification_denied(self):
        self.assertFalse(authorize(user(Role.ADMIN), Action.READ_DOCUMENT, Resource(TENANT_A, classification="secret-unknown")))

if __name__ == "__main__":
    unittest.main()
