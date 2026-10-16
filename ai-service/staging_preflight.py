"""Validate staging configuration shape without logging credentials."""
import os
from urllib.parse import urlsplit

REQUIRED = (
    "EVOLVE_RUNTIME_DATABASE_URL",
    "EVOLVE_OIDC_ISSUER",
    "EVOLVE_OIDC_AUDIENCE",
    "EVOLVE_OIDC_JWKS_URL",
)

def validate_config(env):
    errors = []
    for key in REQUIRED:
        if not env.get(key, "").strip():
            errors.append(key + ": missing")
    for key in ("EVOLVE_OIDC_ISSUER", "EVOLVE_OIDC_JWKS_URL"):
        raw = env.get(key, "")
        if raw:
            try:
                u = urlsplit(raw)
                if u.scheme != "https" or not u.hostname or u.username or u.password or u.query or u.fragment:
                    errors.append(key + ": invalid HTTPS URL")
            except ValueError:
                errors.append(key + ": malformed URL")
    dsn = env.get("EVOLVE_RUNTIME_DATABASE_URL", "")
    if dsn:
        try:
            u = urlsplit(dsn)
            if u.scheme not in ("postgresql", "postgres") or not u.hostname:
                errors.append("EVOLVE_RUNTIME_DATABASE_URL: invalid PostgreSQL URL")
        except ValueError:
            errors.append("EVOLVE_RUNTIME_DATABASE_URL: malformed URL")
    return errors

if __name__ == "__main__":
    failures = validate_config(os.environ)
    for failure in failures:
        print("FAIL:", failure)
    if failures:
        raise SystemExit(1)
    print("PASS: configuration shape only; connectivity and permissions still require tests")
