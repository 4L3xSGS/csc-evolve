import type { EvidenceRecord } from "./assess-evidence";

/** Storage port only. An adapter must enforce authentication, tenant isolation, encryption and audit. */
export interface EvidenceRepository {
  insert(record: EvidenceRecord, actorId: string): Promise<void>;
  list(tenantId: string, assessmentId: string, actorId: string): Promise<readonly EvidenceRecord[]>;
  get(tenantId: string, assessmentId: string, evidenceId: string, actorId: string): Promise<EvidenceRecord | null>;
  updateReview(tenantId: string, assessmentId: string, evidenceId: string, actorId: string, review: "accepted" | "rejected"): Promise<void>;
}
export interface EvidenceAccessContext {
  tenantId: string;
  actorId: string;
  permissions: readonly ("evidence:read" | "evidence:write" | "evidence:review")[];
}
export function assertEvidenceAccess(ctx: EvidenceAccessContext, tenantId: string, permission: EvidenceAccessContext["permissions"][number]): void {
  if (!ctx.tenantId.trim() || !ctx.actorId.trim() || ctx.tenantId !== tenantId || !ctx.permissions.includes(permission)) {
    throw new Error("evidence access denied");
  }
}
