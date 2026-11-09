/**
 * ASSESS diagnostic handoff: pure orchestration of existing guarded contracts.
 * Does not read tenant data, invoke models, or execute methods.
 */
import { routeAgentWork } from "./agent-orchestration";
import { validateAgentHandoff, type AgentHandoff } from "./agent-handoff";
import { recommendMethods, type MethodRequest, type MethodRecommendation } from "./method-intelligence";

export interface AssessDiagnosticRequest {
  objectiveId: string;
  tenantId: string;
  authenticatedTenantId: string;
  objective: string;
  evidenceRefs: readonly string[];
  method: Omit<MethodRequest, "objective">;
}

export interface AssessDiagnosticResult {
  status: "blocked" | "needs_evidence" | "awaiting_human_review";
  issues: string[];
  handoff: AgentHandoff | null;
  recommendation: MethodRecommendation | null;
  requiresHumanApproval: true;
}

export function prepareAssessDiagnostic(request: AssessDiagnosticRequest): AssessDiagnosticResult {
  const blocked = (issues: string[]): AssessDiagnosticResult => ({
    status: "blocked", issues, handoff: null, recommendation: null, requiresHumanApproval: true,
  });
  if (!request || typeof request !== "object" || !request.method || typeof request.method !== "object")
    return blocked(["Invalid ASSESS request"]);
  if (!request.authenticatedTenantId || request.tenantId !== request.authenticatedTenantId)
    return blocked(["Tenant boundary mismatch"]);

  const route = routeAgentWork({
    objectiveId: request.objectiveId, tenantId: request.tenantId,
    objective: request.objective, phase: "assess",
    evidenceRefs: request.evidenceRefs, approvedByHuman: false,
  });
  if (route.status !== "ready_for_human_review")
    return blocked(["Invalid diagnostic route"]);

  let recommendation: MethodRecommendation;
  try {
    recommendation = recommendMethods({ ...request.method, objective: request.objective });
  } catch {
    return blocked(["Invalid method selection input"]);
  }

  const needsEvidence = request.evidenceRefs.length === 0 ||
    recommendation.decision === "request_information";
  const handoff: AgentHandoff = {
    objectiveId: request.objectiveId, tenantId: request.tenantId,
    phase: "assess", from: "diagnostic-evidence", to: "method-intelligence",
    status: needsEvidence ? "needs_evidence" : "awaiting_human_review",
    evidenceRefs: request.evidenceRefs,
    rationale: recommendation.rationale, approvedByHuman: false,
  };
  const validation = validateAgentHandoff(handoff, request.authenticatedTenantId);
  if (!validation.valid) return blocked(validation.issues);

  return {
    status: needsEvidence ? "needs_evidence" : "awaiting_human_review",
    issues: needsEvidence ? ["Additional verified evidence or goal information required"] : [],
    handoff, recommendation, requiresHumanApproval: true,
  };
}
