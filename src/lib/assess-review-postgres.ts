/**
 * PostgreSQL transaction adapter contract for ASSESS reviews.
 * Requires a caller-owned tenant-scoped transaction and parameterized queries.
 * No database connection is created here.
 */
import type { AssessReviewDecision } from "./assess-review-decision";
import type { ReviewAuditStore } from "./assess-review-service";

export interface PgQueryResult<T> { rows: T[] }
export interface PgTransactionClient {
  query<T = Record<string, unknown>>(sql: string, values?: readonly unknown[]): Promise<PgQueryResult<T>>;
}
export interface PgTransactionRunner {
  transaction<T>(tenantId: string, actorId: string, fn: (client: PgTransactionClient) => Promise<T>): Promise<T>;
}

const safeId = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0 && value.length <= 256;

/**
 * Requires pre-provisioned tables and RLS policies:
 * assess_review_decisions(id, tenant_id, objective_id, reviewer_id,
 *   decision, rationale, recommendation_fingerprint, evidence_refs)
 * assess_review_audit(id, tenant_id, review_id, reviewer_id, event_type)
 * Runner must BEGIN/COMMIT/ROLLBACK atomically and set trusted tenant and actor context.\n * Runner must reject untrusted tenant IDs and set RLS context using SET LOCAL.
 */
export function createPgAssessReviewAuditStore(runner: PgTransactionRunner): ReviewAuditStore {
  return {
    async saveDecisionAndAuditAtomically(input: AssessReviewDecision) {
      if (!runner || typeof runner.transaction !== "function") throw Error("Transaction runner unavailable");
      return runner.transaction(input.tenantId, input.reviewerId, async client => {
        const review = await client.query<{ id: string }>(
          `INSERT INTO assess_review_decisions
           (tenant_id, objective_id, reviewer_id, decision, rationale, recommendation_fingerprint, evidence_refs, idempotency_key)
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)
           ON CONFLICT (tenant_id, idempotency_key) DO NOTHING
           RETURNING id`,
          [input.tenantId, input.objectiveId, input.reviewerId, input.decision,
            input.rationale, input.recommendationFingerprint, JSON.stringify(input.evidenceRefs), input.idempotencyKey],
        );
        const recordId = review.rows[0]?.id;
        if (!recordId) {
          // PostgreSQL's unique index serializes competing inserts for the same key.
          // A replay must match every material field and the authenticated reviewer.
          const existing = await client.query<{
            id: string; objective_id: string; reviewer_id: string;
            decision: string; rationale: string; recommendation_fingerprint: string;
            evidence_refs: unknown; audit_id: string | null;
          }>(
            `SELECT d.id::text AS id, d.objective_id, d.reviewer_id, d.decision,
                    d.rationale, d.recommendation_fingerprint, d.evidence_refs,
                    a.id::text AS audit_id
               FROM assess_review_decisions d
               LEFT JOIN assess_review_audit a
                 ON a.review_id = d.id AND a.tenant_id = d.tenant_id
              WHERE d.tenant_id = $1 AND d.idempotency_key = $2
                AND d.reviewer_id = $3
              ORDER BY a.id ASC LIMIT 1`,
            [input.tenantId, input.idempotencyKey, input.reviewerId],
          );
          const row = existing.rows[0];
          if (!row) throw Error("Idempotency conflict: original receipt unavailable");
          const storedEvidence = typeof row.evidence_refs === "string"
            ? JSON.parse(row.evidence_refs) as unknown : row.evidence_refs;
          if (row.objective_id !== input.objectiveId ||
              row.reviewer_id !== input.reviewerId ||
              row.decision !== input.decision ||
              row.rationale !== input.rationale ||
              row.recommendation_fingerprint !== input.recommendationFingerprint ||
              JSON.stringify(storedEvidence) !== JSON.stringify(input.evidenceRefs)) {
            throw Error("Idempotency conflict: payload differs from original");
          }
          const auditId = row.audit_id;
          if (!safeId(row.id) || !safeId(auditId))
            throw Error("Idempotency conflict: original audit receipt unavailable");
          return { recordId: row.id, auditId };
        }
        if (!safeId(recordId)) throw Error("Decision insert did not return id");
        const audit = await client.query<{ id: string }>(
          `INSERT INTO assess_review_audit
           (tenant_id, review_id, reviewer_id, event_type)
           VALUES ($1, $2, $3, $4)
           RETURNING id`,
          [input.tenantId, recordId, input.reviewerId, "assess_review_" + input.decision],
        );
        const auditId = audit.rows[0]?.id;
        if (!safeId(auditId)) throw Error("Audit insert did not return id");
        return { recordId, auditId };
      });
    },
  };
}
