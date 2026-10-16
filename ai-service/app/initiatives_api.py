"""Tenant-scoped initiative inventory. All operations require verified OIDC and RLS."""
from decimal import Decimal
from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field, ConfigDict
from .process_api import identity_from_header, tenant_or_422, fail_closed
from .data_access import tenant_session
from .governance import Action

router = APIRouter(prefix="/v1/organizations/{tenant_id}/initiatives", tags=["initiatives"])

class InitiativeCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    process_id: str
    title: str = Field(min_length=2, max_length=200)
    expected_benefit: Decimal | None = Field(default=None, ge=0)

@router.get("")
def list_initiatives(tenant_id: str, authorization: str | None = Header(default=None)):
    tenant = tenant_or_422(tenant_id)
    identity = identity_from_header(authorization)
    try:
        with tenant_session(identity, tenant, Action.READ_PROCESS) as (conn, _):
            rows = conn.execute(
                "SELECT id::text,process_id::text,title,status,expected_benefit,realized_benefit "
                "FROM evolve.initiatives WHERE tenant_id=%s ORDER BY created_at DESC LIMIT 200",
                (tenant,),
            ).fetchall()
            fields = ("id","process_id","title","status","expected_benefit","realized_benefit")
            return {"items": [dict(zip(fields, row)) for row in rows]}
    except Exception as exc:
        fail_closed(exc)

@router.post("", status_code=201)
def create_initiative(tenant_id: str, payload: InitiativeCreate,
                      authorization: str | None = Header(default=None)):
    tenant = tenant_or_422(tenant_id)
    process = tenant_or_422(payload.process_id)
    identity = identity_from_header(authorization)
    try:
        with tenant_session(identity, tenant, Action.INITIATIVE_CREATE) as (conn, principal):
            row = conn.execute(
                "INSERT INTO evolve.initiatives (tenant_id,process_id,title,expected_benefit,owner_subject_id) "
                "SELECT %s,p.id,%s,%s,%s FROM evolve.processes p WHERE p.tenant_id=%s AND p.id=%s::uuid "
                "RETURNING id::text,process_id::text,title,status,expected_benefit",
                (tenant,payload.title,payload.expected_benefit,principal.subject_id,tenant,process),
            ).fetchone()
            if row is None:
                raise HTTPException(status_code=404, detail="Process not found")
            conn.execute(
                "INSERT INTO evolve.audit_events (tenant_id,actor_subject_id,action,entity_type,entity_id) "
                "VALUES (%s,%s,'initiative.created','initiative',%s::uuid)",
                (tenant,principal.subject_id,row[0]),
            )
            return dict(zip(("id","process_id","title","status","expected_benefit"),row))
    except HTTPException:
        raise
    except Exception as exc:
        fail_closed(exc)

class InitiativeUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str | None = Field(default=None, min_length=2, max_length=200)
    expected_benefit: Decimal | None = Field(default=None, ge=0)

@router.patch("/{initiative_id}")
def update_initiative(tenant_id: str, initiative_id: str, payload: InitiativeUpdate,
                      authorization: str | None = Header(default=None)):
    tenant = tenant_or_422(tenant_id)
    initiative = tenant_or_422(initiative_id)
    changes = payload.model_dump(exclude_unset=True)
    if not changes or any(value is None for value in changes.values()):
        raise HTTPException(status_code=422, detail="Provide non-null editable fields")
    identity = identity_from_header(authorization)
    try:
        with tenant_session(identity, tenant, Action.INITIATIVE_CREATE) as (conn, principal):
            assignments = ", ".join(f"{field} = %s" for field in changes)
            row = conn.execute(
                f"UPDATE evolve.initiatives SET {assignments} WHERE tenant_id=%s AND id=%s::uuid "
                "AND status='proposed' RETURNING id::text,process_id::text,title,status,expected_benefit",
                [*changes.values(), tenant, initiative],
            ).fetchone()
            if row is None:
                raise HTTPException(status_code=404, detail="Proposed initiative not found")
            conn.execute(
                "INSERT INTO evolve.audit_events (tenant_id,actor_subject_id,action,entity_type,entity_id) "
                "VALUES (%s,%s,'initiative.updated','initiative',%s::uuid)",
                (tenant,principal.subject_id,initiative),
            )
            return dict(zip(("id","process_id","title","status","expected_benefit"),row))
    except HTTPException:
        raise
    except Exception as exc:
        fail_closed(exc)

@router.post("/{initiative_id}/approve")
def approve_initiative(tenant_id: str, initiative_id: str,
                       authorization: str | None = Header(default=None)):
    """Only authorized approvers other than the proposer may approve."""
    tenant = tenant_or_422(tenant_id)
    initiative = tenant_or_422(initiative_id)
    identity = identity_from_header(authorization)
    try:
        with tenant_session(identity, tenant, Action.INITIATIVE_APPROVE) as (conn, principal):
            row = conn.execute(
                "UPDATE evolve.initiatives SET status='approved',approved_by=%s,approved_at=now() "
                "WHERE tenant_id=%s AND id=%s::uuid AND status='proposed' "
                "AND owner_subject_id IS NOT NULL AND owner_subject_id <> %s "
                "RETURNING id::text,status,approved_by",
                (principal.subject_id,tenant,initiative,principal.subject_id),
            ).fetchone()
            if row is None:
                raise HTTPException(status_code=409, detail="Initiative cannot be approved")
            conn.execute(
                "INSERT INTO evolve.audit_events (tenant_id,actor_subject_id,action,entity_type,entity_id) "
                "VALUES (%s,%s,'initiative.approved','initiative',%s::uuid)",
                (tenant,principal.subject_id,initiative),
            )
            return dict(zip(("id","status","approved_by"),row))
    except HTTPException:
        raise
    except Exception as exc:
        fail_closed(exc)

@router.post("/{initiative_id}/start")
def start_initiative(tenant_id: str, initiative_id: str,
                     authorization: str | None = Header(default=None)):
    """Only approved initiatives can enter execution."""
    tenant = tenant_or_422(tenant_id)
    initiative = tenant_or_422(initiative_id)
    identity = identity_from_header(authorization)
    try:
        with tenant_session(identity, tenant, Action.INITIATIVE_EXECUTE) as (conn, principal):
            row = conn.execute(
                "UPDATE evolve.initiatives SET status='in_progress' "
                "WHERE tenant_id=%s AND id=%s::uuid AND status='approved' "
                "RETURNING id::text,status",
                (tenant, initiative),
            ).fetchone()
            if row is None:
                raise HTTPException(status_code=409, detail="Only approved initiatives may start")
            conn.execute(
                "INSERT INTO evolve.audit_events (tenant_id,actor_subject_id,action,entity_type,entity_id) "
                "VALUES (%s,%s,'initiative.started','initiative',%s::uuid)",
                (tenant,principal.subject_id,initiative),
            )
            return dict(zip(("id","status"),row))
    except HTTPException:
        raise
    except Exception as exc:
        fail_closed(exc)

class InitiativeCompletion(BaseModel):
    model_config = ConfigDict(extra="forbid")
    realized_benefit: Decimal = Field(ge=0)

@router.post("/{initiative_id}/complete")
def complete_initiative(tenant_id: str, initiative_id: str, payload: InitiativeCompletion,
                        authorization: str | None = Header(default=None)):
    tenant = tenant_or_422(tenant_id)
    initiative = tenant_or_422(initiative_id)
    identity = identity_from_header(authorization)
    try:
        with tenant_session(identity, tenant, Action.INITIATIVE_EXECUTE) as (conn, principal):
            row = conn.execute(
                "UPDATE evolve.initiatives SET status='completed',realized_benefit=%s "
                "WHERE tenant_id=%s AND id=%s::uuid AND status='in_progress' "
                "RETURNING id::text,status,expected_benefit,realized_benefit",
                (payload.realized_benefit,tenant,initiative),
            ).fetchone()
            if row is None:
                raise HTTPException(status_code=409, detail="Only in-progress initiatives may complete")
            conn.execute(
                "INSERT INTO evolve.audit_events (tenant_id,actor_subject_id,action,entity_type,entity_id) "
                "VALUES (%s,%s,'initiative.completed','initiative',%s::uuid)",
                (tenant,principal.subject_id,initiative),
            )
            return dict(zip(("id","status","expected_benefit","realized_benefit"),row))
    except HTTPException:
        raise
    except Exception as exc:
        fail_closed(exc)
