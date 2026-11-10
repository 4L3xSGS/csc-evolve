import { planGovernedWork, type AgentWorkRequest, type GovernedPlan, type OperationalAgent } from "./agent-orchestration";
import { recommendMethods, type MethodRequest, type MethodRecommendation } from "./method-intelligence";

export interface IntegratedDecisionRequest extends AgentWorkRequest {
  authenticatedTenantId: string;
  method: Omit<MethodRequest, "objective">;
  evidence: readonly { ref: string; verified: boolean }[];
}
export interface IntegratedDecision {
  status: "blocked" | "needs_evidence" | "awaiting_human_review";
  objectiveId: string;
  tenantId: string;
  plan: GovernedPlan | null;
  methods: MethodRecommendation | null;
  selectedAgents: readonly OperationalAgent[];
  evidenceRefs: readonly string[];
  rationale: string;
  rejectedAlternatives: readonly { id: string; reason: string }[];
  issues: readonly string[];
  requiresHumanApproval: true;
  executionAuthorized: false;
}
/** Pure decision proposal. Identity, evidence authenticity and approvals must be checked server-side. */
export function prepareIntegratedDecision(request: IntegratedDecisionRequest): IntegratedDecision {
  const base = (status: IntegratedDecision["status"], issues: string[], plan: GovernedPlan | null = null, methods: MethodRecommendation | null = null): IntegratedDecision => ({
    status, objectiveId: typeof request?.objectiveId === "string" ? request.objectiveId : "",
    tenantId: typeof request?.tenantId === "string" ? request.tenantId : "",
    plan, methods, selectedAgents: status === "awaiting_human_review" ? (plan?.operationalAgents ?? []) : [],
    evidenceRefs: status === "awaiting_human_review" ? request.evidenceRefs : [],
    rationale: methods?.rationale ?? plan?.rationale ?? "Invalid request or unverified evidence.",
    rejectedAlternatives: methods?.rejectedAlternatives.map(a => ({ id: a.methodId, reason: a.reason })) ?? [],
    issues, requiresHumanApproval: true, executionAuthorized: false,
  });
  if (!request || !request.method || !Array.isArray(request.evidence) ||
      typeof request.authenticatedTenantId !== "string" || !request.authenticatedTenantId ||
      request.tenantId !== request.authenticatedTenantId) return base("blocked", ["Invalid input or tenant boundary mismatch"]);
  const plan = planGovernedWork(request);
  if (plan.status !== "awaiting_human_review") return base("blocked", ["Invalid orchestration route"], plan);
  if (!Array.isArray(request.evidenceRefs) || request.evidenceRefs.length === 0 ||
      new Set(request.evidenceRefs).size !== request.evidenceRefs.length ||
      request.evidence.length !== request.evidenceRefs.length ||
      request.evidence.some(e => !e || typeof e.ref !== "string" || !e.verified || !request.evidenceRefs.includes(e.ref)) ||
      new Set(request.evidence.map(e => e.ref)).size !== request.evidence.length)
    return base("needs_evidence", ["Evidence references must be complete, unique and verified by a trusted adapter"], plan);
  if (!["causal", "prioritize", "risk", "model", "improve", "simple-action"].includes(request.method.goal as string)) return base("blocked", ["Unknown method goal"], plan);
  let methods: MethodRecommendation;
  try { methods = recommendMethods({ ...request.method, objective: request.objective }); }
  catch { return base("blocked", ["Invalid method request"], plan); }
  if (methods.decision === "request_information") return base("needs_evidence", ["Method selection requires additional information"], plan, methods);
  return base("awaiting_human_review", [], plan, methods);
}
