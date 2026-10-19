import type { ReviewRepository } from "./review-service";
import type { StoredReview } from "./review-store";
import type { ApprovalDecision, ReviewRecord } from "./approval";

export interface ReviewSqlClient {
  query<T>(sql: string, values: readonly unknown[]): Promise<{ rows: T[] }>;
}
type Row = { id: string; tenant_id: string; proposer_id: string; record: ReviewRecord };
function mapRow(row: Row): StoredReview {
  return { id: row.id, tenantId: row.tenant_id, proposerId: row.proposer_id, record: row.record };
}
/** Caller must establish a transaction with SET LOCAL app.tenant_id using verified identity. */
export class PostgresReviewRepository implements ReviewRepository {
  constructor(private readonly client: ReviewSqlClient) {}
  async create(item: StoredReview): Promise<void> {
    await this.client.query(
      "INSERT INTO evolve_ai_reviews (tenant_id, id, proposer_id, record) VALUES ($1,$2,$3,$4::jsonb)",
      [item.tenantId, item.id, item.proposerId, JSON.stringify(item.record)],
    );
  }
  async find(id: string, tenantId: string): Promise<StoredReview | undefined> {
    const result = await this.client.query<Row>(
      "SELECT id, tenant_id, proposer_id, record FROM evolve_ai_reviews WHERE tenant_id=$1 AND id=$2",
      [tenantId, id],
    );
    return result.rows[0] ? mapRow(result.rows[0]) : undefined;
  }
  async decidePending(id: string, tenantId: string, decision: ApprovalDecision, reviewerId: string): Promise<StoredReview> {
    if (!reviewerId || reviewerId !== decision.reviewerId) throw new Error("Invalid reviewer");
    const result = await this.client.query<Row>(
      "UPDATE evolve_ai_reviews SET record=jsonb_set(jsonb_set(record, '{state}', to_jsonb($3::text)), '{decision}', $4::jsonb), updated_at=NOW() WHERE tenant_id=$1 AND id=$2 AND proposer_id<>$5 AND record->>'state'='pending_review' RETURNING id,tenant_id,proposer_id,record",
      [tenantId, id, decision.decision, JSON.stringify(decision), reviewerId],
    );
    if (result.rows.length !== 1) throw new Error("Review unavailable");
    return mapRow(result.rows[0]);
  }
}
