import unittest
from unittest.mock import MagicMock, patch
from uuid import uuid4

from app.governance import Role
from app.membership_repository import lookup_active_membership
from app.oidc_identity import OIDCConfig, verify_access_token
from app.security_context import AccessDenied

CONFIG = OIDCConfig("https://identity.example", "evolve-api", "https://identity.example/jwks")


class OIDCAndMembershipTests(unittest.TestCase):
    def test_invalid_config_rejected(self):
        for url in ("http://identity.example/jwks", "https://other.example/jwks"):
            with self.subTest(url=url), self.assertRaises(ValueError):
                OIDCConfig(CONFIG.issuer, CONFIG.audience, url).validate()

    def test_empty_token_denied(self):
        with self.assertRaises(AccessDenied):
            verify_access_token("", CONFIG)

    def test_verified_claims(self):
        with patch("jwt.PyJWKClient") as jwks, patch("jwt.decode") as decode:
            jwks.return_value.get_signing_key_from_jwt.return_value.key = object()
            decode.return_value = {"sub": "person-1"}
            identity = verify_access_token("signed.jwt.token", CONFIG)
            self.assertEqual(identity.subject_id, "person-1")
            self.assertEqual(decode.call_args.kwargs["audience"], "evolve-api")
            self.assertEqual(decode.call_args.kwargs["algorithms"], ["RS256"])

    def test_invalid_signature_denied(self):
        with patch("jwt.PyJWKClient") as jwks:
            jwks.return_value.get_signing_key_from_jwt.side_effect = ValueError("bad signature")
            with self.assertRaises(AccessDenied):
                verify_access_token("invalid.jwt.token", CONFIG)

    def test_membership_query_is_parameterized(self):
        tenant = str(uuid4())
        connection = MagicMock()
        cursor = connection.cursor.return_value.__enter__.return_value
        cursor.fetchall.return_value = [("analyst",), ("approver",)]
        membership = lookup_active_membership(connection, "person-1", tenant)
        self.assertEqual(membership.roles, frozenset({Role.ANALYST, Role.APPROVER}))
        statement, params = cursor.execute.call_args.args
        self.assertIn("%s::uuid", statement)
        self.assertEqual(params, (tenant, "person-1"))

    def test_revoked_membership_denied(self):
        connection = MagicMock()
        connection.cursor.return_value.__enter__.return_value.fetchall.return_value = []
        self.assertIsNone(lookup_active_membership(connection, "person-1", str(uuid4())))


if __name__ == "__main__":
    unittest.main()
