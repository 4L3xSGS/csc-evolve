"""PostgreSQL-backed membership lookup; requires a trusted, least-privilege connection.

Bootstrap access to memberships must be mediated by a trusted database role or
SECURITY DEFINER function; ordinary tenant-RLS runtime access is insufficient
before tenant context has been established.
"""
from .governance import Role
from .security_context import ActiveMembership, AccessDenied


def lookup_active_membership(connection, subject_id: str, tenant_id: str) -> ActiveMembership | None:
    """For use only with a privileged, audited identity-lookup connection.

    IMPORTANT: do not grant broad membership SELECT to the application runtime.
    """
    if not subject_id or not tenant_id:
        raise AccessDenied("Invalid membership lookup")
    with connection.cursor() as cursor:
        cursor.execute(
            """SELECT role FROM evolve.memberships
               WHERE tenant_id = %s::uuid AND subject_id = %s AND active = true""",
            (tenant_id, subject_id),
        )
        rows = cursor.fetchall()
    if not rows:
        return None
    try:
        roles = frozenset(Role(row[0]) for row in rows)
    except (ValueError, IndexError, TypeError) as exc:
        raise AccessDenied("Invalid stored role") from exc
    return ActiveMembership(tenant_id, subject_id, roles, True)
