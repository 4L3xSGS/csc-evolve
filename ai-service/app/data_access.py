"""Tenant-scoped repository gateway. Not an HTTP endpoint.

Only validated OIDC subject and active memberships may establish RLS context.
Do not expose arbitrary SQL, accept browser-provided roles, or use migration-owner
credentials. This is defense-in-depth; custom GUCs alone cannot stop SQL injection.
"""
from contextlib import contextmanager
import os
import psycopg
from .identity import Identity, validate_tenant_id
from .governance import Action, Principal, Resource, Role, authorize

class AccessDenied(PermissionError):
    pass

@contextmanager
def tenant_session(identity: Identity, tenant_id: str, required_action: Action):
    tenant = validate_tenant_id(tenant_id)
    dsn = os.getenv("EVOLVE_RUNTIME_DATABASE_URL")
    if not dsn:
        raise RuntimeError("Runtime database is not configured")
    if not identity.subject_id:
        raise AccessDenied("Missing authenticated subject")
    with psycopg.connect(dsn) as conn:
        if conn.info.user in {"postgres", "evolve_migrator"}:
            raise RuntimeError("Refusing privileged database account")
        with conn.transaction():
            # Tenant ID is a requested scope, NOT a trusted authority.
            # Verify subject membership before exposing data.
            conn.execute("SELECT set_config('evolve.tenant_id', %s, true)", (tenant,))
            conn.execute("SELECT set_config('evolve.actor_id', %s, true)", (identity.subject_id,))
            rows = conn.execute(
                "SELECT role FROM evolve.memberships WHERE tenant_id=%s AND subject_id=%s AND active=true",
                (tenant, identity.subject_id),
            ).fetchall()
            roles = frozenset(Role(row[0]) for row in rows)
            principal = Principal(identity.subject_id, tenant, roles, active=bool(roles))
            if not authorize(principal, required_action, Resource(tenant)):
                raise AccessDenied("Insufficient permissions")
            yield conn, principal

def list_processes(identity: Identity, tenant_id: str) -> list[dict]:
    with tenant_session(identity, tenant_id, Action.READ_PROCESS) as (conn, _):
        rows = conn.execute(
            "SELECT id::text, code, name, kind, status FROM evolve.processes "
            "WHERE tenant_id=%s ORDER BY code LIMIT 200",
            (validate_tenant_id(tenant_id),),
        ).fetchall()
        return [dict(zip(("id", "code", "name", "kind", "status"), row)) for row in rows]
