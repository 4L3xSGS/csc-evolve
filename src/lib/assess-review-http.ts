/** HTTP ASSESS review boundary. No browser-provided identity is authoritative. */
import { submitAssessReview, type AuthenticatedReviewPrincipal, type ReviewAuditStore,
  type ReviewEvidenceStore, type ReviewObjectiveStore } from "./assess-review-service";
import type { AssessReviewDecision } from "./assess-review-decision";

export interface ReviewHttpDependencies {
  authenticate(request: Request): Promise<AuthenticatedReviewPrincipal | null>;
  objectives: ReviewObjectiveStore;
  evidence: ReviewEvidenceStore;
  audit: ReviewAuditStore;
  allowedOrigins: readonly string[];
}
const json = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export async function handleAssessReviewPost(request: Request, deps: ReviewHttpDependencies): Promise<Response> {
  if (request.method !== "POST") return json(405, { error: "Method not allowed" });
  if (!deps?.authenticate || !deps.objectives || !deps.evidence || !deps.audit ||
      !Array.isArray(deps.allowedOrigins) || deps.allowedOrigins.length === 0)
    return json(503, { error: "Review service unavailable" });
  // Reject cross-origin and missing-Origin state-changing requests, including
  // same-site sibling subdomains. Never derive trusted origins from Host headers.
  const origin = request.headers.get("origin");
  if (!origin || !deps.allowedOrigins.includes(origin) ||
      request.headers.get("sec-fetch-site") === "cross-site")
    return json(403, { error: "Origin not authorized" });
  let principal: AuthenticatedReviewPrincipal | null;
  try { principal = await deps.authenticate(request); } catch { return json(401, { error: "Unauthorized" }); }
  if (!principal) return json(401, { error: "Unauthorized" });
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))
    return json(415, { error: "JSON required" });
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > 16384) return json(413, { error: "Payload too large" });
  let payload: unknown;
  try {
    const body = await request.text();
    if (body.length > 16384) return json(413, { error: "Payload too large" });
    payload = JSON.parse(body);
  } catch { return json(400, { error: "Invalid JSON" }); }
  if (!payload || typeof payload !== "object" || Array.isArray(payload))
    return json(400, { error: "Invalid decision" });
  const supplied = payload as Partial<AssessReviewDecision>;
  // Tenant and reviewer are exclusively derived from the authenticated server session.
  if ((supplied.tenantId && supplied.tenantId !== principal.tenantId) ||
      (supplied.reviewerId && supplied.reviewerId !== principal.reviewerId))
    return json(403, { error: "Identity mismatch" });
  const input = { ...supplied, tenantId: principal.tenantId, reviewerId: principal.reviewerId } as AssessReviewDecision;
  const result = await submitAssessReview(input, principal, deps.evidence, deps.audit, deps.objectives);
  if (result.status === "rejected") return json(403, { error: result.reason });
  return json(200, { status: "recorded", recordId: result.recordId, auditId: result.auditId });
}
