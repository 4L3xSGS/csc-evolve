import type { EvidenceRecord } from "./assess-evidence";
import { assertEvidenceAccess, type EvidenceAccessContext } from "./assess-evidence-repository";

/** Test-only adapter. Volatile memory, never use for production or cross-instance persistence. */
export class InMemoryEvidenceStore {
  private readonly records = new Map<string, EvidenceRecord>();
  private key(tenantId: string, assessmentId: string, id: string): string {
    return JSON.stringify([tenantId, assessmentId, id]);
  }
  async insert(ctx: EvidenceAccessContext, record: EvidenceRecord): Promise<void> {
    assertEvidenceAccess(ctx, record.tenantId, "evidence:write");
    if (!record.id.trim() || !record.assessmentId.trim() || !record.source.trim() || !Number.isFinite(Date.parse(record.capturedAt))) throw new Error("invalid evidence");
    if (record.review !== "pending" || record.reviewerId || record.reviewedAt) throw new Error("new evidence must await independent review");
    const key = this.key(record.tenantId, record.assessmentId, record.id);
    if (this.records.has(key)) throw new Error("duplicate evidence");
    this.records.set(key, structuredClone(record));
  }
  async list(ctx: EvidenceAccessContext, assessmentId: string): Promise<readonly EvidenceRecord[]> {
    assertEvidenceAccess(ctx, ctx.tenantId, "evidence:read");
    if (!assessmentId.trim()) throw new Error("assessment required");
    return [...this.records.values()].filter(r => r.tenantId === ctx.tenantId && r.assessmentId === assessmentId).map(r => structuredClone(r));
  }
  async get(ctx: EvidenceAccessContext, assessmentId: string, evidenceId: string): Promise<EvidenceRecord | null> {
    assertEvidenceAccess(ctx, ctx.tenantId, "evidence:read");
    const record = this.records.get(this.key(ctx.tenantId, assessmentId, evidenceId));
    return record ? structuredClone(record) : null;
  }
  async updateReview(ctx: EvidenceAccessContext, assessmentId: string, evidenceId: string, review: "accepted" | "rejected", reviewedAt: string): Promise<void> {
    assertEvidenceAccess(ctx, ctx.tenantId, "evidence:review");
    if (!Number.isFinite(Date.parse(reviewedAt))) throw new Error("invalid review timestamp");
    const key = this.key(ctx.tenantId, assessmentId, evidenceId);
    const record = this.records.get(key);
    if (!record) throw new Error("evidence not found");
    if (record.review !== "pending") throw new Error("review already finalized");
    this.records.set(key, { ...record, review, reviewerId: ctx.actorId, reviewedAt });
  }
}
