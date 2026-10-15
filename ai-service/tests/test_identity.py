import os
import unittest
from unittest.mock import patch, MagicMock
from app.identity import verify_access_token, IdentityConfigurationError, validate_tenant_id
from app.data_access import tenant_session, AccessDenied
from app.governance import Action

ENV = {"EVOLVE_OIDC_ISSUER": "https://login.example.org/realm",
       "EVOLVE_OIDC_AUDIENCE": "evolve-api",
       "EVOLVE_OIDC_JWKS_URL": "https://login.example.org/realm/jwks"}

class IdentityTests(unittest.TestCase):
    def test_missing_configuration_fails_closed(self):
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(IdentityConfigurationError):
                verify_access_token("Bearer x")

    def test_missing_bearer_rejected(self):
        with patch.dict(os.environ, ENV, clear=True):
            with self.assertRaises(ValueError):
                verify_access_token(None)

    def test_untrusted_jwks_rejected(self):
        with patch.dict(os.environ, {**ENV, "EVOLVE_OIDC_JWKS_URL": "https://evil.example/jwks"}, clear=True):
            with self.assertRaises(IdentityConfigurationError):
                verify_access_token("Bearer x")

    @patch("app.identity.jwt.decode")
    @patch("app.identity.PyJWKClient")
    def test_signature_and_claims_checked(self, client, decode):
        client.return_value.get_signing_key_from_jwt.return_value.key = "public-key"
        decode.return_value = {"sub": "subject-1"}
        with patch.dict(os.environ, ENV, clear=True):
            identity = verify_access_token("Bearer valid.jwt.token")
        self.assertEqual(identity.subject_id, "subject-1")
        self.assertEqual(decode.call_args.kwargs["algorithms"], ["RS256"])
        self.assertEqual(decode.call_args.kwargs["audience"], "evolve-api")
        self.assertEqual(decode.call_args.kwargs["issuer"], ENV["EVOLVE_OIDC_ISSUER"])

    def test_invalid_tenant_rejected(self):
        with self.assertRaises(ValueError):
            validate_tenant_id("tenant-from-browser")

    def test_unconfigured_db_rejected(self):
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(RuntimeError):
                with tenant_session(MagicMock(subject_id="subject-1"), "00000000-0000-4000-8000-000000000001", Action.READ_PROCESS):
                    pass

if __name__ == "__main__":
    unittest.main()
