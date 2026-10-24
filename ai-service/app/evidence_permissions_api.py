"""Evidence permission decisions from verified OIDC identity and active DB memberships."""
from fastapi import APIRouter, Header
from .process_api import identity_from_header, tenant_or_422, fail_closed
from .data_access import tenant_session
from .governance import Action, Resource, authorize

router = APIRouter(prefix="/v1/evidence", tags=["evidence-permissions"])

@router.get("/permissions")
def evidence_permissions(organization_id: str, authorization: str | None = Header(default=None)):
    tenant = tenant_or_422(organization_id)
    identity = identity_from_header(authorization)
    try:
        # Read process permission is a prerequisite to evidence discovery.
        # tenant_session checks the verified subject against ACTIVE DB memberships.
        with tenant_session(identity, tenant, Action.READ_PROCESS) as (_, principal):
            resource = Resource(tenant_id=tenant)
            mapping = (
                ("evidence:read", Action.READ_PROCESS),
                ("evidence:write", Action.ASSESS_DRAFT),
                ("evidence:review", Action.ASSESS_APPROVE),
            )
            permissions = [name for name, action in mapping if authorize(principal, action, resource)]
            return {"organization_id": tenant, "actor_id": principal.subject_id,
                    "permissions": permissions}
    except Exception as exc:
        fail_closed(exc)
