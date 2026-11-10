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


/**
 * Target architecture classification. Legacy AgentId remains unchanged for
 * compatibility with persisted handoffs and existing tests.
 * Sources are not operational AI agents; governance is a mandatory control.
 */
export type CapabilitySource = "assess-diagnostic" | "monitor-metrics";
export type TransversalService = "evolve-orchestrator" | "method-intelligence";
export type OperationalAgent =
  | "process-designer" | "automation-architect" | "implementation-planner" | "quality-reviewer"
  | "performance-analyst" | "benchmark-researcher" | "benchmark-analysts"
  | "opportunity-simulation" | "improvement-strategist";

export interface GovernedPlan {
  status: "awaiting_human_review" | "request_information";
  phase: JourneyPhase;
  sources: readonly CapabilitySource[];
  services: readonly TransversalService[];
  operationalAgents: readonly OperationalAgent[];
  controls: readonly ["tenant-boundary", "evidence-traceability", "human-review", "audit"];
  rationale: string;
  requiresHumanApproval: true;
}

/** Planning only: never executes agents, models, writes or external calls. */
export function planGovernedWork(request: AgentWorkRequest): GovernedPlan {
  const routed = routeAgentWork(request);
  const phase = request?.phase;
  const validPhase = phase === "assess" || phase === "execute" || phase === "monitor" || phase === "optimize";
  const sources: CapabilitySource[] = phase === "assess" ? ["assess-diagnostic"] : phase === "monitor" ? ["monitor-metrics"] : [];
  const operationalAgents: OperationalAgent[] =
    phase === "execute" ? ["process-designer"] :
    phase === "optimize" ? ["performance-analyst", "improvement-strategist"] : [];
  const ready = validPhase && routed.status === "ready_for_human_review";
  return {
    status: ready ? "awaiting_human_review" : "request_information",
    phase: validPhase ? phase : "assess",
    sources: ready ? sources : [],
    services: ready ? ["evolve-orchestrator", "method-intelligence"] : [],
    operationalAgents: ready ? operationalAgents : [],
    controls: ["tenant-boundary", "evidence-traceability", "human-review", "audit"],
    rationale: ready
      ? "Proposed minimum-capability route only; method selection and governance review precede execution."
      : "Invalid or incomplete request; no operational agent may be scheduled.",
    requiresHumanApproval: true,
  };
}
