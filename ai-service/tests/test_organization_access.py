import unittest
from unittest.mock import patch, MagicMock
from uuid import uuid4
from fastapi import HTTPException
from app.organization_access_api import organization_access

class OrganizationAccessTests(unittest.TestCase):
    @patch("app.organization_access_api.tenant_session")
    @patch("app.organization_access_api.identity_from_header")
    def test_member_allowed(self, identity, scope):
        tenant = str(uuid4())
        identity.return_value = MagicMock(subject_id="member")
        result = organization_access(tenant, "Bearer test")
        self.assertEqual(result, {"organization_id": tenant, "authorized": True})
        scope.assert_called_once()

    def test_invalid_id_denied(self):
        with self.assertRaises(HTTPException) as caught:
            organization_access("invalid", "Bearer test")
        self.assertEqual(caught.exception.status_code, 422)
