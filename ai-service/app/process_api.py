"""Protected inventory endpoints. No unauthenticated fallback."""
from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field, ConfigDict
import jwt
import psycopg
from .identity import verify_access_token, IdentityConfigurationError, validate_tenant_id
from .data_access import list_processes, tenant_session, AccessDenied
from .governance import Action

router = APIRouter(prefix="/v1/organizations/{tenant_id}/processes", tags=["process-inventory"])

class ProcessCreate(BaseModel):
    code: str = Field(min_length=1, max_length=60, pattern=r"^[A-Za-z0-9._-]+$")
    name: str = Field(min_length=2, max_length=200)
    kind: str = Field(pattern=r"^(macroprocess|process|subprocess)$")
    objective: str = Field(default="", max_length=2000)

def identity_from_header(authorization: str | None):
    if not authorization or not authorization.startswith('Bearer ') or not authorization[7:].strip():
        raise HTTPException(status_code=401, detail='Invalid or missing access token')
    try:
        return verify_access_token(authorization)
    except IdentityConfigurationError as exc:
        raise HTTPException(status_code=503, detail="Identity provider is not configured") from exc
    except (ValueError, jwt.PyJWTError) as exc:
        raise HTTPException(status_code=401, detail="Invalid or missing access token") from exc
    except Exception as exc:
        # No fail-open on JWKS connectivity, parsing, or signature errors.
        raise HTTPException(status_code=401, detail="Unable to validate access token") from exc

def tenant_or_422(tenant_id: str) -> str:
    try:
        return validate_tenant_id(tenant_id)
    except (ValueError, TypeError) as exc:
        raise HTTPException(status_code=422, detail="Invalid organization ID") from exc

def fail_closed(exc: Exception):
    if isinstance(exc, AccessDenied):
        raise HTTPException(status_code=403, detail="Access denied") from exc
    if isinstance(exc, (psycopg.Error, RuntimeError)):
        raise HTTPException(status_code=503, detail="Data service unavailable") from exc
    raise exc

@router.get("")
def get_processes(tenant_id: str, authorization: str | None = Header(default=None)):
    tenant = tenant_or_422(tenant_id)
    identity = identity_from_header(authorization)
    try:
        return {"items": list_processes(identity, tenant)}
    except Exception as exc:
        fail_closed(exc)

@router.post("", status_code=201)
def create_process(tenant_id: str, payload: ProcessCreate,
                   authorization: str | None = Header(default=None)):
    tenant = tenant_or_422(tenant_id)
    identity = identity_from_header(authorization)
    try:
        with tenant_session(identity, tenant, Action.EDIT_PROCESS) as (conn, principal):
            row = conn.execute(
                "INSERT INTO evolve.processes (tenant_id,code,name,kind,objective,owner_subject_id) "
                "VALUES (%s,%s,%s,%s,%s,%s) RETURNING id::text,code,name,kind,status",
                (tenant, payload.code, payload.name, payload.kind, payload.objective, principal.subject_id),
            ).fetchone()
            conn.execute(
                "INSERT INTO evolve.audit_events (tenant_id,actor_subject_id,action,entity_type,entity_id) "
                "VALUES (%s,%s,'process.created','process',%s::uuid)",
                (tenant, principal.subject_id, row[0]),
            )
            return dict(zip(("id", "code", "name", "kind", "status"), row))
    except psycopg.errors.UniqueViolation as exc:
        raise HTTPException(status_code=409, detail="Process code already exists") from exc
    except Exception as exc:
        fail_closed(exc)

class ProcessUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    """Explicit editable fields; no tenant, owner or status mutation."""
    name: str | None = Field(default=None, min_length=2, max_length=200)
    objective: str | None = Field(default=None, max_length=2000)

@router.patch("/{process_id}")
def update_process(tenant_id: str, process_id: str, payload: ProcessUpdate,
                   authorization: str | None = Header(default=None)):
    tenant = tenant_or_422(tenant_id)
    process = tenant_or_422(process_id)
    changes = payload.model_dump(exclude_unset=True)
    if not changes or any(value is None for value in changes.values()):
        raise HTTPException(status_code=422, detail="Provide non-null editable fields")
    identity = identity_from_header(authorization)
    try:
        with tenant_session(identity, tenant, Action.EDIT_PROCESS) as (conn, principal):
            # Field names are fixed server-side, never interpolated from arbitrary user input.
            assignments = ", ".join(f"{field} = %s" for field in changes)
            values = [*changes.values(), tenant, process]
            row = conn.execute(
                f"UPDATE evolve.processes SET {assignments} WHERE tenant_id = %s AND id = %s::uuid "
                "RETURNING id::text, code, name, kind, status",
                values,
            ).fetchone()
            if row is None:
                raise HTTPException(status_code=404, detail="Process not found")
            conn.execute(
                "INSERT INTO evolve.audit_events (tenant_id,actor_subject_id,action,entity_type,entity_id) "
                "VALUES (%s,%s,'process.updated','process',%s::uuid)",
                (tenant, principal.subject_id, process),
            )
            return dict(zip(("id", "code", "name", "kind", "status"), row))
    except HTTPException:
        raise
    except Exception as exc:
        fail_closed(exc)
