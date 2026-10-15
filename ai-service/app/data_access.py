"""Tenant-scoped repository gateway. Not an HTTP endpoint.

Only validated OIDC subject and active memberships may establish RLS context.
Do not expose arbitrary SQL, accept browser-provided roles, or use migration-owner
credentials. This is defense-in-depth; custom GUCs alone cannot stop SQL injection.
"""
from contextlib import contextmanager
import os
import psycopg
from .identity import Identity, validate_tenant_id
from .governance import Action, Resource
from .runtime_authorization import establish_principal, require_permission, AccessDenied

@contextmanager
def tenant_session(identity: Identity, tenant_id: str, required_action: Action):
    tenant = validate_tenant_id(tenant_id)
    dsn = os.getenv("EVOLVE_RUNTIME_DATABASE_URL")
    if not dsn:
        raise RuntimeError("Runtime database is not configured")
    if not identity.subject_id:
        raise AccessDenied("Missing authenticated subject")
    with psycopg.connect(dsn) as conn:
        role = conn.execute(
            "SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user"
        ).fetchone()
        if role is None or role[0] or role[1]:
            raise RuntimeError("Refusing privileged database role")
        owns_tables = conn.execute(
            """SELECT EXISTS (
                 SELECT 1 FROM pg_class c
                 JOIN pg_namespace n ON n.oid = c.relnamespace
                 WHERE n.nspname = 'evolve' AND c.relkind IN ('r','p')
                   AND pg_get_userbyid(c.relowner) = current_user
               )"""
        ).fetchone()[0]
        if owns_tables:
            raise RuntimeError("Runtime role must not own EVOLVE tables")
        with conn.transaction():
            # Tenant ID is a requested scope, NOT a trusted authority.
            # Verify subject membership before exposing data.
            conn.execute("SELECT set_config('evolve.tenant_id', %s, true)", (tenant,))
            conn.execute("SELECT set_config('evolve.actor_id', %s, true)", (identity.subject_id,))
            rows = conn.execute(
                "SELECT role FROM evolve.memberships WHERE tenant_id=%s AND subject_id=%s AND active=true",
                (tenant, identity.subject_id),
            ).fetchall()
            principal = establish_principal(identity, tenant, rows)
            require_permission(principal, required_action, Resource(tenant))
            yield conn, principal

def list_processes(identity: Identity, tenant_id: str) -> list[dict]:
    with tenant_session(identity, tenant_id, Action.READ_PROCESS) as (conn, _):
        rows = conn.execute(
            "SELECT id::text, code, name, kind, status FROM evolve.processes "
            "WHERE tenant_id=%s ORDER BY code LIMIT 200",
            (validate_tenant_id(tenant_id),),
        ).fetchall()
        return [dict(zip(("id", "code", "name", "kind", "status"), row)) for row in rows]
