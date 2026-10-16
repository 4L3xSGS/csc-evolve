"""Verify access to one organization using existing membership authorization."""
from fastapi import APIRouter, Header
from .process_api import identity_from_header, tenant_or_422, fail_closed
from .data_access import tenant_session
from .governance import Action

router = APIRouter(prefix="/v1/organizations", tags=["organization-access"])

@router.get("/{tenant_id}/access")
def organization_access(tenant_id: str, authorization: str | None = Header(default=None)):
    tenant = tenant_or_422(tenant_id)
    identity = identity_from_header(authorization)
    try:
        with tenant_session(identity, tenant, Action.READ_PROCESS):
            return {"organization_id": tenant, "authorized": True}
    except Exception as exc:
        fail_closed(exc)
