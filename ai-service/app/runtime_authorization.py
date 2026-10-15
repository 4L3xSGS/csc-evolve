"""Single EVOLVE runtime authorization boundary.

Reuse app.identity for verified OIDC identities and app.governance for policy.
Never trust tenant IDs or roles from token claims or request bodies.
"""
from uuid import UUID
from .governance import Action, Principal, Resource, Role, authorize


class AccessDenied(PermissionError):
    pass


def establish_principal(identity, tenant_id: str, membership_rows) -> Principal:
    """Build principal only from server-side, active membership query results."""
    if not getattr(identity, "subject_id", None):
        raise AccessDenied("Authenticated identity required")
    try:
        tenant = str(UUID(tenant_id))
    except (ValueError, TypeError, AttributeError) as exc:
        raise AccessDenied("Invalid tenant") from exc
    try:
        roles = frozenset(Role(row[0]) for row in membership_rows)
    except (ValueError, TypeError, IndexError) as exc:
        raise AccessDenied("Invalid membership roles") from exc
    if not roles:
        raise AccessDenied("Active membership required")
    return Principal(identity.subject_id, tenant, roles, active=True)


def require_permission(principal: Principal, action: Action, resource: Resource) -> None:
    if not authorize(principal, action, resource):
        raise AccessDenied("Access denied")
