"""Protected Monitor read model: tenant-scoped initiative value and lifecycle."""
from fastapi import APIRouter, Header
from .process_api import identity_from_header, tenant_or_422, fail_closed
from .data_access import tenant_session
from .governance import Action

router = APIRouter(prefix="/v1/organizations/{tenant_id}/monitor", tags=["monitor"])

@router.get("/initiatives/summary")
def initiative_summary(tenant_id: str, authorization: str | None = Header(default=None)):
    tenant = tenant_or_422(tenant_id)
    identity = identity_from_header(authorization)
    try:
        with tenant_session(identity, tenant, Action.READ_INDICATOR) as (conn, _):
            row = conn.execute(
                "SELECT COUNT(*)::integer, "
                "COUNT(*) FILTER (WHERE status='proposed')::integer, "
                "COUNT(*) FILTER (WHERE status='approved')::integer, "
                "COUNT(*) FILTER (WHERE status='in_progress')::integer, "
                "COUNT(*) FILTER (WHERE status='completed')::integer, "
                "COUNT(*) FILTER (WHERE status='cancelled')::integer, "
                "COALESCE(SUM(expected_benefit),0), "
                "COALESCE(SUM(realized_benefit) FILTER (WHERE status='completed'),0) "
                "FROM evolve.initiatives WHERE tenant_id=%s",
                (tenant,),
            ).fetchone()
            fields=("total","proposed","approved","in_progress","completed","cancelled",
                    "expected_benefit","realized_benefit")
            return dict(zip(fields,row))
    except Exception as exc:
        fail_closed(exc)
