"""Trusted runtime boundary for EVOLVE tenant authorization.

Only verified identity adapters may construct VerifiedIdentity. Do not build this
object from request JSON, unverified JWT claims, or client-provided tenant IDs.
"""
from dataclasses import dataclass
from typing import Callable, TypeVar
from uuid import UUID

from .governance import Action, Principal, Resource, Role, authorize

T = TypeVar("T")


class AccessDenied(PermissionError):
    pass


@dataclass(frozen=True)
class VerifiedIdentity:
    subject_id: str
    issuer: str
    audience: str


@dataclass(frozen=True)
class ActiveMembership:
    tenant_id: str
    subject_id: str
    roles: frozenset[Role]
    active: bool


def establish_principal(
    identity: VerifiedIdentity,
    tenant_id: str,
    membership_lookup: Callable[[str, str], ActiveMembership | None],
) -> Principal:
    """Resolve membership server-side; fail closed on mismatch or inactivity."""
    if not identity.subject_id or not identity.issuer or not identity.audience:
        raise AccessDenied("Identity not verified")
    try:
        tenant = str(UUID(tenant_id))
    except (ValueError, TypeError, AttributeError) as exc:
        raise AccessDenied("Invalid tenant identifier") from exc
    membership = membership_lookup(identity.subject_id, tenant)
    if (
        membership is None
        or not membership.active
        or membership.subject_id != identity.subject_id
        or membership.tenant_id != tenant
        or not membership.roles
    ):
        raise AccessDenied("Active membership required")
    return Principal(identity.subject_id, tenant, membership.roles, active=True)


def require_action(principal: Principal, action: Action, resource: Resource) -> None:
    if not authorize(principal, action, resource):
        raise AccessDenied("Access denied")


def run_in_tenant_transaction(connection, principal: Principal, operation: Callable[[object], T]) -> T:
    """Execute parameterized application work in a tenant-scoped transaction.

    connection must be a dedicated runtime role with no BYPASSRLS. The caller
    must return the connection to its pool only after transaction cleanup.
    """
    if not principal.active:
        raise AccessDenied("Inactive principal")
    tenant = str(UUID(principal.tenant_id))
    with connection.transaction():
        with connection.cursor() as cursor:
            cursor.execute("SELECT set_config('evolve.tenant_id', %s, true)", (tenant,))
            cursor.execute("SELECT set_config('evolve.actor_id', %s, true)", (principal.subject_id,))
        return operation(connection)
