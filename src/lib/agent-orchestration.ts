/**
 * EVOLVE agent orchestration: pure, fail-closed routing.
 * No model calls, tenant data access, or autonomous side effects.
 */
export type JourneyPhase = "assess" | "execute" | "monitor" | "optimize";
export type AgentId =
  | "method-intelligence"
  | "diagnostic-evidence"
  | "intervention-design"
  | "performance-monitor"
  | "optimization-learning"
  | "governance-audit";

export interface AgentWorkRequest {
  objectiveId: string;
  tenantId: string;
  objective: string;
  phase: JourneyPhase;
  evidenceRefs: readonly string[];
  approvedByHuman: boolean;
}

export interface AgentRoute {
  status: "ready_for_human_review" | "request_information";
  agents: readonly AgentId[];
  rationale: string;
  requiresHumanApproval: true;
}

const PHASE_AGENT: Record<JourneyPhase, AgentId> = {
  assess: "diagnostic-evidence",
  execute: "intervention-design",
  monitor: "performance-monitor",
  optimize: "optimization-learning",
};

const validId = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= 256;

export function routeAgentWork(request: AgentWorkRequest): AgentRoute {
  if (
    !validId(request.objectiveId) ||
    !validId(request.tenantId) ||
    !validId(request.objective) ||
    !Array.isArray(request.evidenceRefs) ||
    request.evidenceRefs.length > 50 ||
    !request.evidenceRefs.every(validId) ||
    !Object.prototype.hasOwnProperty.call(PHASE_AGENT, request.phase)
  ) {
    return {
      status: "request_information",
      agents: [],
      rationale: "Objective, tenant, phase and evidence references require validation.",
      requiresHumanApproval: true,
    };
  }

  const agents: AgentId[] = [PHASE_AGENT[request.phase]];
  if (request.phase === "assess") agents.push("method-intelligence");
  agents.push("governance-audit");

  return {
    status: "ready_for_human_review",
    agents,
    rationale: request.approvedByHuman
      ? "Route prepared; prior approval does not authorize automatic execution or publication."
      : "Proposed route only; human review is required before execution.",
    requiresHumanApproval: true,
  };
}
