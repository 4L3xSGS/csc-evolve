/**
 * Server-side boundary for eventual F1-backed ASSESS review persistence.
 * This module does not provide a database, authentication or a default adapter.
 */
import {
  validateAssessReviewDecision,
  type AssessReviewDecision,
} from "./assess-review-decision";

export interface AuthenticatedReviewPrincipal {
  tenantId: string;
  reviewerId: string;
  permissions: readonly string[];
}
export interface ReviewObjectiveStore {
  objectiveBelongsToTenantAndReviewer(tenantId: string, objectiveId: string, reviewerId: string): Promise<boolean>;
}
export interface ReviewEvidenceStore {
  evidenceBelongsToObjective(tenantId: string, objectiveId: string, evidenceRefs: readonly string[]): Promise<boolean>;
}
export interface ReviewDecisionStore {
  saveDecisionAtomically(input: AssessReviewDecision): Promise<{ recordId: string }>;
}
export interface ReviewAuditStore {
  // Audit MUST be committed in the same database transaction as the decision.
  // The implementation is responsible for enforcing this guarantee.
  saveDecisionAndAuditAtomically(
    input: AssessReviewDecision,
  ): Promise<{ recordId: string; auditId: string }>;
}
export type ReviewSubmissionResult =
  | { status: "recorded"; recordId: string; auditId: string }
  | { status: "rejected"; reason: string };

const validIdentifier = (value: unknown) =>
  typeof value === "string" && value.trim().length > 0 && value.length <= 256;

/**
 * Dependency injection prevents accidental production writes without a real
 * tenant-aware transactional store. Caller MUST authenticate the principal
 * on the server; browser-supplied identities are not trusted.
 */
export async function submitAssessReview(
  input: AssessReviewDecision,
  principal: AuthenticatedReviewPrincipal,
  evidenceStore: ReviewEvidenceStore,
  transactionStore: ReviewAuditStore,
  objectiveStore?: ReviewObjectiveStore,
): Promise<ReviewSubmissionResult> {
  if (!principal || !validIdentifier(principal.tenantId) ||
      !validIdentifier(principal.reviewerId) || !Array.isArray(principal.permissions) ||
      !principal.permissions.includes("assess:review"))
    return { status: "rejected", reason: "Reviewer is not authorized" };

  const validation = validateAssessReviewDecision(input, principal.tenantId, principal.reviewerId);
  if (!validation.valid)
    return { status: "rejected", reason: validation.issues.join("; ") };

  if (!objectiveStore || typeof objectiveStore.objectiveBelongsToTenantAndReviewer !== "function" ||
      !evidenceStore || typeof evidenceStore.evidenceBelongsToObjective !== "function" ||
      !transactionStore || typeof transactionStore.saveDecisionAndAuditAtomically !== "function")
    return { status: "rejected", reason: "Required persistence dependencies unavailable" };

  try {
    if (!(await objectiveStore.objectiveBelongsToTenantAndReviewer(principal.tenantId, input.objectiveId, principal.reviewerId)))
      return { status: "rejected", reason: "Objective is not authorized for reviewer" };
    if (!(await evidenceStore.evidenceBelongsToObjective(principal.tenantId, input.objectiveId, input.evidenceRefs)))
      return { status: "rejected", reason: "Evidence is not authorized for tenant" };
    const saved = await transactionStore.saveDecisionAndAuditAtomically(input);
    if (!validIdentifier(saved?.recordId) || !validIdentifier(saved?.auditId))
      return { status: "rejected", reason: "Transaction did not return an audit receipt" };
    return { status: "recorded", recordId: saved.recordId, auditId: saved.auditId };
  } catch {
    return { status: "rejected", reason: "Review transaction failed" };
  }
}
