"""Discover organizations only from verified subject and actor-scoped RLS."""
import os
import psycopg
from fastapi import APIRouter, Header
from .process_api import identity_from_header, fail_closed

router = APIRouter(prefix="/v1/organizations", tags=["organization-discovery"])

def list_authorized_organizations(identity):
    if not identity.subject_id:
        raise ValueError("Missing verified subject")
    dsn = os.getenv("EVOLVE_RUNTIME_DATABASE_URL")
    if not dsn:
        raise RuntimeError("Runtime database is not configured")
    with psycopg.connect(dsn) as conn:
        role = conn.execute(
            "SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname=current_user"
        ).fetchone()
        if role is None or role[0] or role[1]:
            raise RuntimeError("Refusing privileged database role")
        owns = conn.execute(
            "SELECT EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace "
            "WHERE n.nspname='evolve' AND c.relkind IN ('r','p') "
            "AND pg_get_userbyid(c.relowner)=current_user)"
        ).fetchone()[0]
        if owns:
            raise RuntimeError("Runtime role must not own EVOLVE tables")
        with conn.transaction():
            conn.execute("SELECT set_config('evolve.actor_id', %s, true)", (identity.subject_id,))
            conn.execute("SELECT set_config('evolve.tenant_id', '', true)")
            rows = conn.execute(
                "SELECT DISTINCT o.id::text, o.legal_name FROM evolve.organizations o "
                "JOIN evolve.memberships m ON m.tenant_id=o.id "
                "WHERE m.subject_id=%s AND m.active=true ORDER BY o.legal_name LIMIT 100",
                (identity.subject_id,),
            ).fetchall()
            return [{"id": row[0], "name": row[1]} for row in rows]

@router.get("")
def get_authorized_organizations(authorization: str | None = Header(default=None)):
    identity = identity_from_header(authorization)
    try:
        return {"items": list_authorized_organizations(identity)}
    except Exception as exc:
        fail_closed(exc)
