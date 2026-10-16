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

    @patch("app.organization_access_api.tenant_session")
    @patch("app.organization_access_api.identity_from_header")
    def test_inactive_membership_denied(self, identity, scope):
        from app.runtime_authorization import AccessDenied
        identity.return_value = MagicMock(subject_id="nonmember")
        scope.return_value.__enter__.side_effect = AccessDenied("no active membership")
        with self.assertRaises(HTTPException) as caught:
            organization_access(str(uuid4()), "Bearer test")
        self.assertEqual(caught.exception.status_code, 403)

    @patch("app.organization_access_api.identity_from_header")
    def test_missing_bearer_denied(self, identity):
        identity.side_effect = HTTPException(status_code=401, detail="Invalid token")
        with self.assertRaises(HTTPException) as caught:
            organization_access(str(uuid4()), None)
        self.assertEqual(caught.exception.status_code, 401)

    def test_invalid_id_denied(self):
        with self.assertRaises(HTTPException) as caught:
            organization_access("invalid", "Bearer test")
        self.assertEqual(caught.exception.status_code, 422)
