"""OIDC access-token verification boundary. Configure issuer, audience and JWKS URL server-side."""
from dataclasses import dataclass
from urllib.parse import urlparse

from .security_context import AccessDenied, VerifiedIdentity


@dataclass(frozen=True)
class OIDCConfig:
    issuer: str
    audience: str
    jwks_url: str
    algorithm: str = "RS256"

    def validate(self) -> None:
        issuer = urlparse(self.issuer)
        jwks = urlparse(self.jwks_url)
        if (issuer.scheme != "https" or not issuer.netloc or issuer.query or issuer.fragment
                or jwks.scheme != "https" or not jwks.netloc or jwks.query or jwks.fragment
                or jwks.hostname != issuer.hostname or not self.audience
                or self.algorithm not in {"RS256", "ES256"}):
            raise ValueError("Invalid OIDC configuration")


def verify_access_token(token: str, config: OIDCConfig) -> VerifiedIdentity:
    """Verify a JWT against trusted JWKS; never trust claims without verification.

    Requires PyJWT[crypto]; use HTTPS JWKS controlled by the configured issuer.
    """
    config.validate()
    if not token or len(token) > 16384:
        raise AccessDenied("Invalid bearer token")
    try:
        import jwt
        from jwt import PyJWKClient
        key = PyJWKClient(config.jwks_url, cache_jwk_set=True, lifespan=300).get_signing_key_from_jwt(token)
        claims = jwt.decode(
            token, key.key, algorithms=[config.algorithm],
            issuer=config.issuer, audience=config.audience,
            options={"require": ["exp", "iat", "iss", "aud", "sub"]},
            leeway=30,
        )
    except (Exception) as exc:
        # Do not disclose cryptographic or claim-validation details to clients.
        raise AccessDenied("Token verification failed") from exc
    subject = claims.get("sub")
    if not isinstance(subject, str) or not subject.strip():
        raise AccessDenied("Missing subject")
    return VerifiedIdentity(subject, config.issuer, config.audience)
