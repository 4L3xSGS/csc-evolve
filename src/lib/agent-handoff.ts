/**
 * EVOLVE agent handoff contract. Validation is deterministic and has no side effects.
 * All references are opaque identifiers; no tenant data is fetched by this module.
 */
import type { AgentId, JourneyPhase } from "./agent-orchestration";

export type HandoffStatus = "proposed" | "needs_evidence" | "awaiting_human_review";
export interface AgentHandoff {
  objectiveId: string;
  tenantId: string;
  phase: JourneyPhase;
  from: AgentId;
  to: AgentId;
  status: HandoffStatus;
  evidenceRefs: readonly string[];
  rationale: string;
  approvedByHuman: boolean;
}

export type HandoffValidation =
  | { valid: true; requiresHumanApproval: true }
  | { valid: false; issues: string[]; requiresHumanApproval: true };

const AGENTS: readonly AgentId[] = [
  "method-intelligence", "diagnostic-evidence", "intervention-design",
  "performance-monitor", "optimization-learning", "governance-audit",
];
const PHASES: readonly JourneyPhase[] = ["assess", "execute", "monitor", "optimize"];
const id = (v: unknown) => typeof v === "string" && v.trim().length > 0 && v.length <= 256;
const isAgent = (v: unknown): v is AgentId => AGENTS.includes(v as AgentId);

export function validateAgentHandoff(handoff: AgentHandoff, expectedTenantId: string): HandoffValidation {
  const issues: string[] = [];
  if (!id(expectedTenantId) || handoff.tenantId !== expectedTenantId) issues.push("Tenant boundary mismatch");
  if (!id(handoff.objectiveId)) issues.push("Invalid objective reference");
  if (!PHASES.includes(handoff.phase)) issues.push("Unknown journey phase");
  if (!isAgent(handoff.from) || !isAgent(handoff.to)) issues.push("Unknown agent");
  if (handoff.from === handoff.to) issues.push("Self-handoff is not allowed");
  if (!["proposed", "needs_evidence", "awaiting_human_review"].includes(handoff.status)) issues.push("Invalid handoff status");
  if (!id(handoff.rationale) || handoff.rationale.length > 5000) issues.push("Missing or excessive rationale");
  if (!Array.isArray(handoff.evidenceRefs) || handoff.evidenceRefs.length > 50 ||
      !handoff.evidenceRefs.every(id)) issues.push("Invalid evidence references");
  if (handoff.status === "awaiting_human_review" && Array.isArray(handoff.evidenceRefs) && handoff.evidenceRefs.length === 0)
    issues.push("Human review requires traceable evidence");
  if (issues.length) return { valid: false, issues, requiresHumanApproval: true };
  return { valid: true, requiresHumanApproval: true };
}
