import { prepareIntegratedDecision, type IntegratedDecisionRequest } from "./integrated-agent-decision";

/** A3 proposal contract: no execution, persistence, network calls or approval grants. */
export interface SupervisedOrchestrationProposal {
  status: "blocked" | "needs_evidence" | "awaiting_human_review";
  objectiveId: string;
  tenantId: string;
  phase: string;
  selectedAgents: readonly string[];
  selectedMethods: readonly string[];
  evidenceRefs: readonly string[];
  rationale: string;
  rejectedAlternatives: readonly { id: string; reason: string }[];
  issues: readonly string[];
  governance: {
    requiresHumanApproval: true;
    executionAuthorized: false;
    auditRequired: true;
    evidenceVerifiedByCaller: boolean;
  };
}
export function prepareSupervisedOrchestration(request: IntegratedDecisionRequest): SupervisedOrchestrationProposal {
  const decision = prepareIntegratedDecision(request);
  return {
    status: decision.status,
    objectiveId: decision.objectiveId,
    tenantId: decision.tenantId,
    phase: typeof request?.phase === "string" ? request.phase : "",
    selectedAgents: decision.selectedAgents,
    selectedMethods: decision.methods?.selectedMethods ?? [],
    evidenceRefs: decision.evidenceRefs,
    rationale: decision.rationale,
    rejectedAlternatives: decision.rejectedAlternatives,
    issues: decision.issues,
    governance: {
      requiresHumanApproval: true,
      executionAuthorized: false,
      auditRequired: true,
      evidenceVerifiedByCaller: false,
    },
  };
}
