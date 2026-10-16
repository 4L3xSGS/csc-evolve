import unittest
from staging_preflight import validate_config

GOOD = {
    "EVOLVE_RUNTIME_DATABASE_URL": "postgresql://app:placeholder@localhost:5432/evolve",
    "EVOLVE_OIDC_ISSUER": "https://identity.example.test/",
    "EVOLVE_OIDC_AUDIENCE": "evolve-api",
    "EVOLVE_OIDC_JWKS_URL": "https://identity.example.test/.well-known/jwks.json",
}

class StagingPreflightTests(unittest.TestCase):
    def test_valid_shape(self):
        self.assertEqual(validate_config(GOOD), [])

    def test_missing_configuration_fails_closed(self):
        self.assertEqual(len(validate_config({})), 4)

    def test_rejects_insecure_identity_endpoints(self):
        bad = {**GOOD, "EVOLVE_OIDC_ISSUER": "http://identity.example.test"}
        self.assertTrue(validate_config(bad))

    def test_rejects_non_postgresql_dsn(self):
        bad = {**GOOD, "EVOLVE_RUNTIME_DATABASE_URL": "sqlite:///local.db"}
        self.assertTrue(validate_config(bad))

    def test_errors_do_not_contain_credentials(self):
        bad = {**GOOD, "EVOLVE_OIDC_JWKS_URL": "https://name:private-value@identity.example.test/keys"}
        self.assertNotIn("private-value", str(validate_config(bad)))

if __name__ == "__main__":
    unittest.main()
