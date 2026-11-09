/** F1 authorization adapters. Requires provisioned RLS-protected F1 authorization tables.
 * All checks execute with a trusted tenant and actor transaction context.
 */
import type { PgTransactionRunner } from "./assess-review-postgres";
import type { ReviewMembershipResolver } from "./assess-review-auth0";
import type { ReviewObjectiveStore, ReviewEvidenceStore } from "./assess-review-service";
const valid = (x: unknown): x is string => typeof x === "string" && x.trim().length > 0 && x.length <= 256;

export function createF1AssessAuthorizationAdapters(runner: PgTransactionRunner): {
  membership: ReviewMembershipResolver;
  objectives: ReviewObjectiveStore;
  evidence: ReviewEvidenceStore;
} {
  return {
    membership: {
      async resolveReviewMembership(subject) {
        if (!valid(subject)) return null;
        // Identity mapping is resolved via dedicated least-privilege identity lookup,
        // not through a tenant context supplied by the HTTP client.
        const rows = await runner.transaction("identity-lookup", "identity-lookup", client =>
          client.query<{ tenant_id: string; reviewer_id: string }>(
            `SELECT tenant_id, reviewer_id FROM f1_assess_memberships
             WHERE auth0_subject = $1 AND active = true AND can_review = true
             LIMIT 2`, [subject]));
        // Ambiguous multi-tenant memberships must be selected via an authenticated
        // server-side tenant-selection flow; never pick one arbitrarily.
        if (rows.rows.length !== 1) return null;
        const row = rows.rows[0];
        if (!valid(row.tenant_id) || !valid(row.reviewer_id)) return null;
        return { tenantId: row.tenant_id, reviewerId: row.reviewer_id, permissions: ["assess:review"] };
      }
    },
    objectives: {
      async objectiveBelongsToTenantAndReviewer(tenantId, objectiveId, reviewerId) {
        if (![tenantId, objectiveId, reviewerId].every(valid)) return false;
        const result = await runner.transaction(tenantId, reviewerId, client =>
          client.query<{ allowed: boolean }>(
            `SELECT EXISTS (
              SELECT 1 FROM f1_assess_objective_reviewers
              WHERE tenant_id = $1 AND objective_id = $2 AND reviewer_id = $3 AND active = true
            ) AS allowed`, [tenantId, objectiveId, reviewerId]));
        return result.rows[0]?.allowed === true;
      }
    },
    evidence: {
      async evidenceBelongsToObjective(tenantId, objectiveId, evidenceRefs) {
        if (!valid(tenantId) || !valid(objectiveId) ||
            !Array.isArray(evidenceRefs) || evidenceRefs.length < 1 ||
            evidenceRefs.length > 50 || !evidenceRefs.every(valid) ||
            new Set(evidenceRefs).size !== evidenceRefs.length) return false;
        const result = await runner.transaction(tenantId, "evidence-check", client =>
          client.query<{ matches: number }>(
            `SELECT count(DISTINCT evidence_ref)::int AS matches
             FROM f1_assess_objective_evidence
             WHERE tenant_id = $1 AND objective_id = $2
               AND evidence_ref = ANY($3::text[]) AND active = true`,
            [tenantId, objectiveId, evidenceRefs]));
        return result.rows[0]?.matches === evidenceRefs.length;
      }
    }
  };
}
