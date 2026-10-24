"""Runtime negative tests for evidence permission endpoint, using isolated dependency fakes.

No customer database or external identity service is accessed.
"""
import sys
import types
import unittest
from contextlib import contextmanager
from unittest.mock import patch
from fastapi import HTTPException
from app.evidence_permissions_api import evidence_permissions
from app.governance import Principal, Role
from app.data_access import AccessDenied

TENANT_A = "11111111-1111-4111-8111-111111111111"
TENANT_B = "22222222-2222-4222-8222-222222222222"

class Identity:
    subject_id = "subject-a"

class EvidencePermissionRuntimeTests(unittest.TestCase):
    def test_missing_token_is_denied(self):
        with self.assertRaises(HTTPException) as caught:
            evidence_permissions(TENANT_A, None)
        self.assertEqual(caught.exception.status_code, 401)

    def test_invalid_tenant_is_rejected(self):
        with self.assertRaises(HTTPException) as caught:
            evidence_permissions("not-a-uuid", "Bearer anything")
        self.assertEqual(caught.exception.status_code, 422)

    def test_active_analyst_receives_read_and_write_not_review(self):
        principal = Principal("subject-a", TENANT_A, frozenset({Role.ANALYST}))
        @contextmanager
        def session(identity, tenant, action):
            self.assertEqual(tenant, TENANT_A)
            yield object(), principal
        with patch("app.evidence_permissions_api.identity_from_header", return_value=Identity()), patch(
            "app.evidence_permissions_api.tenant_session", side_effect=session
        ):
            result = evidence_permissions(TENANT_A, "Bearer verified")
        self.assertEqual(result["actor_id"], "subject-a")
        self.assertEqual(result["permissions"], ["evidence:read", "evidence:write"])

    def test_approver_can_review_but_not_write(self):
        principal = Principal("subject-a", TENANT_A, frozenset({Role.APPROVER}))
        @contextmanager
        def session(identity, tenant, action):
            yield object(), principal
        with patch("app.evidence_permissions_api.identity_from_header", return_value=Identity()), patch(
            "app.evidence_permissions_api.tenant_session", side_effect=session
        ):
            result = evidence_permissions(TENANT_A, "Bearer verified")
        self.assertEqual(result["permissions"], ["evidence:read", "evidence:review"])

    def test_cross_tenant_membership_is_denied(self):
        def session(*args):
            raise AccessDenied("tenant mismatch")
        with patch("app.evidence_permissions_api.identity_from_header", return_value=Identity()), patch(
            "app.evidence_permissions_api.tenant_session", side_effect=session
        ):
            with self.assertRaises(HTTPException) as caught:
                evidence_permissions(TENANT_B, "Bearer verified")
        self.assertEqual(caught.exception.status_code, 403)

    def test_unavailable_database_is_fail_closed(self):
        def session(*args):
            raise RuntimeError("database unavailable")
        with patch("app.evidence_permissions_api.identity_from_header", return_value=Identity()), patch(
            "app.evidence_permissions_api.tenant_session", side_effect=session
        ):
            with self.assertRaises(HTTPException) as caught:
                evidence_permissions(TENANT_A, "Bearer verified")
        self.assertEqual(caught.exception.status_code, 503)

if __name__ == "__main__":
    unittest.main()
