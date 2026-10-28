import type { EvidenceRecord } from "./assess-evidence";
import { assertEvidenceAccess, type EvidenceAccessContext } from "./assess-evidence-repository";

/** Server-only SQL contract. Caller must supply a trusted, authenticated context. */
export interface SqlStatement {
  run<T extends Record<string, unknown> = Record<string, unknown>>(sql: string, params: readonly unknown[]): Promise<readonly T[]>;
  transaction<T>(fn: (tx: Pick<SqlStatement, "run">) => Promise<T>): Promise<T>;
}
type StoredRow = { payload: string };
const parse = (row: StoredRow): EvidenceRecord => JSON.parse(row.payload) as EvidenceRecord;
/** PostgreSQL adapter: use a dedicated DB role with RLS and transaction-scoped tenant setting. */
export class SqlEvidenceStore {
  constructor(private readonly db: SqlStatement) {}
  private async scoped<T>(ctx: EvidenceAccessContext, permission: EvidenceAccessContext["permissions"][number], fn: (tx: Pick<SqlStatement, "run">) => Promise<T>): Promise<T> {
    assertEvidenceAccess(ctx, ctx.tenantId, permission);
    return this.db.transaction(async tx => {
      await tx.run("SELECT set_config('app.tenant_id', $1, true)", [ctx.tenantId]);
      await tx.run("SELECT set_config('app.actor_id', $1, true)", [ctx.actorId]);
      return fn(tx);
    });
  }
  async insert(ctx: EvidenceAccessContext, record: EvidenceRecord): Promise<void> {
    assertEvidenceAccess(ctx, record.tenantId, "evidence:write");
    if (!record.id.trim() || !record.assessmentId.trim() || !record.source.trim() || !Number.isFinite(Date.parse(record.capturedAt))) throw new Error("invalid evidence");
    if (record.review !== "pending" || record.reviewerId || record.reviewedAt) throw new Error("new evidence must await review");
    await this.scoped(ctx, "evidence:write", async tx => {
      await tx.run("INSERT INTO assess_evidence (tenant_id, assessment_id, evidence_id, payload) VALUES ($1,$2,$3,$4::jsonb)", [ctx.tenantId, record.assessmentId, record.id, JSON.stringify(record)]);
    });
  }
  async list(ctx: EvidenceAccessContext, assessmentId: string): Promise<readonly EvidenceRecord[]> {
    if (!assessmentId.trim()) throw new Error("assessment required");
    return this.scoped(ctx, "evidence:read", async tx => {
      const rows=await tx.run<StoredRow>("SELECT payload::text AS payload FROM assess_evidence WHERE tenant_id=$1 AND assessment_id=$2 ORDER BY evidence_id", [ctx.tenantId, assessmentId]);
      return rows.map(parse);
    });
  }
  async get(ctx: EvidenceAccessContext, assessmentId: string, evidenceId: string): Promise<EvidenceRecord | null> {
    return this.scoped(ctx, "evidence:read", async tx => {
      const rows=await tx.run<StoredRow>("SELECT payload::text AS payload FROM assess_evidence WHERE tenant_id=$1 AND assessment_id=$2 AND evidence_id=$3", [ctx.tenantId, assessmentId, evidenceId]);
      return rows[0] ? parse(rows[0]) : null;
    });
  }
  async updateReview(ctx: EvidenceAccessContext, assessmentId: string, evidenceId: string, review: "accepted" | "rejected", reviewedAt: string): Promise<void> {
    if (!Number.isFinite(Date.parse(reviewedAt))) throw new Error("invalid review timestamp");
    await this.scoped(ctx, "evidence:review", async tx => {
      const rows=await tx.run<StoredRow>("UPDATE assess_evidence SET payload=jsonb_set(jsonb_set(jsonb_set(payload,'{review}',to_jsonb($4::text)),'{reviewerId}',to_jsonb($5::text)),'{reviewedAt}',to_jsonb($6::text)) WHERE tenant_id=$1 AND assessment_id=$2 AND evidence_id=$3 AND payload->>'review'='pending' RETURNING payload::text AS payload", [ctx.tenantId, assessmentId, evidenceId, review, ctx.actorId, reviewedAt]);
      if (rows.length !== 1) throw new Error("evidence not found or already reviewed");
    });
  }
}
