"""EVOLVE v1.6: policy decisions for an already authenticated principal.

This module does NOT authenticate tokens or establish PostgreSQL RLS context.
A trusted identity provider and database session manager must supply those.
"""
from dataclasses import dataclass
from enum import Enum

class Role(str, Enum):
    ADMIN = "admin"
    PROCESS_MANAGER = "process_manager"
    ANALYST = "analyst"
    APPROVER = "approver"
    EXECUTOR = "executor"
    EXECUTIVE_READER = "executive_reader"

class Action(str, Enum):
    READ_PROCESS = "process:read"
    EDIT_PROCESS = "process:edit"
    READ_INDICATOR = "indicator:read"
    WRITE_MEASUREMENT = "measurement:write"
    READ_DOCUMENT = "document:read"
    UPLOAD_DOCUMENT = "document:upload"
    ASSESS_DRAFT = "assessment:draft"
    ASSESS_APPROVE = "assessment:approve"
    INITIATIVE_CREATE = "initiative:create"
    INITIATIVE_APPROVE = "initiative:approve"
    INITIATIVE_EXECUTE = "initiative:execute"
    MANAGE_MEMBERS = "membership:manage"
    READ_AUDIT = "audit:read"

ROLE_ACTIONS: dict[Role, frozenset[Action]] = {
    Role.ADMIN: frozenset(Action),
    Role.PROCESS_MANAGER: frozenset({
        Action.READ_PROCESS, Action.EDIT_PROCESS, Action.READ_INDICATOR,
        Action.WRITE_MEASUREMENT, Action.READ_DOCUMENT, Action.UPLOAD_DOCUMENT,
        Action.ASSESS_DRAFT, Action.INITIATIVE_CREATE, Action.INITIATIVE_EXECUTE,
    }),
    Role.ANALYST: frozenset({
        Action.READ_PROCESS, Action.EDIT_PROCESS, Action.READ_INDICATOR,
        Action.WRITE_MEASUREMENT, Action.READ_DOCUMENT, Action.UPLOAD_DOCUMENT,
        Action.ASSESS_DRAFT, Action.INITIATIVE_CREATE,
    }),
    Role.APPROVER: frozenset({
        Action.READ_PROCESS, Action.READ_INDICATOR, Action.READ_DOCUMENT,
        Action.ASSESS_APPROVE, Action.INITIATIVE_APPROVE,
    }),
    Role.EXECUTOR: frozenset({
        Action.READ_PROCESS, Action.READ_INDICATOR, Action.READ_DOCUMENT,
        Action.WRITE_MEASUREMENT, Action.INITIATIVE_EXECUTE,
    }),
    Role.EXECUTIVE_READER: frozenset({
        Action.READ_PROCESS, Action.READ_INDICATOR, Action.READ_DOCUMENT,
    }),
}

@dataclass(frozen=True)
class Principal:
    subject_id: str
    tenant_id: str
    roles: frozenset[Role]
    active: bool = True

@dataclass(frozen=True)
class Resource:
    tenant_id: str
    owner_subject_id: str | None = None
    classification: str = "internal"

def authorize(principal: Principal, action: Action, resource: Resource,
              *, approver_subject_id: str | None = None) -> bool:
    """Deny by default. Check resource tenancy, role and separation of duties.

    Caller MUST independently check that membership is active in database.
    """
    if not principal.active or not principal.subject_id or not principal.tenant_id:
        return False
    if resource.tenant_id != principal.tenant_id:
        return False
    if not principal.roles or not any(action in ROLE_ACTIONS.get(role, ()) for role in principal.roles):
        return False
    if resource.classification not in {"public", "internal", "confidential", "restricted"}:
        return False
    if action == Action.READ_DOCUMENT and resource.classification in {"confidential", "restricted"}:
        if Role.ADMIN not in principal.roles and Role.PROCESS_MANAGER not in principal.roles:
            return False
    if action in {Action.ASSESS_APPROVE, Action.INITIATIVE_APPROVE}:
        if resource.owner_subject_id == principal.subject_id:
            return False  # no self-approval
        if approver_subject_id is not None and approver_subject_id != principal.subject_id:
            return False
    return True
