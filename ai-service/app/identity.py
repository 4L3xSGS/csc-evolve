"""OIDC access-token verification for EVOLVE (no self-issued tokens).

Caller must configure a trusted HTTPS JWKS endpoint, issuer and audience.
Tenant and roles are deliberately NOT taken from token claims.
"""
import os
from dataclasses import dataclass
from uuid import UUID
import jwt
from jwt import PyJWKClient

@dataclass(frozen=True)
class Identity:
    subject_id: str

class IdentityConfigurationError(RuntimeError):
    pass

def verify_access_token(authorization: str | None) -> Identity:
    issuer = os.getenv("EVOLVE_OIDC_ISSUER", "").rstrip("/")
    audience = os.getenv("EVOLVE_OIDC_AUDIENCE", "")
    jwks_url = os.getenv("EVOLVE_OIDC_JWKS_URL", "")
    if not issuer.startswith("https://") or not audience or not jwks_url.startswith("https://"):
        raise IdentityConfigurationError("OIDC issuer, audience and HTTPS JWKS URL required")
    if not jwks_url.startswith(issuer + "/"):
        raise IdentityConfigurationError("JWKS must belong to configured issuer origin/path")
    if not authorization or not authorization.startswith("Bearer "):
        raise ValueError("Missing bearer access token")
    token = authorization.removeprefix("Bearer ").strip()
    if not token or len(token) > 16384:
        raise ValueError("Invalid bearer token")
    key = PyJWKClient(jwks_url, cache_jwk_set=True, lifespan=300).get_signing_key_from_jwt(token)
    claims = jwt.decode(token, key.key, algorithms=["RS256"], audience=audience,
                        issuer=issuer, options={"require": ["exp", "iat", "iss", "aud", "sub"]},
                        leeway=30)
    subject = claims.get("sub")
    if not isinstance(subject, str) or not subject.strip() or len(subject) > 255:
        raise ValueError("Invalid subject")
    return Identity(subject_id=subject)

def validate_tenant_id(value: str) -> str:
    return str(UUID(value))
