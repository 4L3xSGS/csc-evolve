/**
 * Pure review-decision validation. No authorization, storage or side effects.
 * A valid result is NOT an operational approval until server authorization
 * and audit persistence are implemented.
 */
export interface AssessReviewDecision {
  objectiveId: string;
  idempotencyKey: string;
  tenantId: string;
  reviewerId: string;
  decision: "approved" | "rejected";
  rationale: string;
  evidenceRefs: readonly string[];
  recommendationFingerprint: string;
}

export type AssessReviewValidation =
  | { valid: true; requiresPersistence: true }
  | { valid: false; issues: string[]; requiresPersistence: true };

const nonEmpty = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;

export function validateAssessReviewDecision(
  input: AssessReviewDecision,
  authenticatedTenantId: string,
  authenticatedReviewerId: string,
): AssessReviewValidation {
  const issues: string[] = [];
  if (!input || typeof input !== "object") return { valid: false, issues: ["Invalid decision"], requiresPersistence: true };
  if (!nonEmpty(authenticatedTenantId, 256) || input.tenantId !== authenticatedTenantId)
    issues.push("Tenant boundary mismatch");
  if (!nonEmpty(authenticatedReviewerId, 256) || input.reviewerId !== authenticatedReviewerId)
    issues.push("Reviewer identity mismatch");
  if (!nonEmpty(input.idempotencyKey, 128)) issues.push("Idempotency key is required");
  if (!nonEmpty(input.objectiveId, 256)) issues.push("Invalid objective");
  if (input.decision !== "approved" && input.decision !== "rejected") issues.push("Invalid decision type");
  if (!nonEmpty(input.rationale, 1000)) issues.push("Decision rationale is required");
  if (!nonEmpty(input.recommendationFingerprint, 256)) issues.push("Recommendation fingerprint is required");
  if (!Array.isArray(input.evidenceRefs) || input.evidenceRefs.length === 0 ||
      input.evidenceRefs.length > 50 || !input.evidenceRefs.every(ref => nonEmpty(ref, 256)))
    issues.push("Traceable evidence is required");
  return issues.length
    ? { valid: false, issues, requiresPersistence: true }
    : { valid: true, requiresPersistence: true };
}
