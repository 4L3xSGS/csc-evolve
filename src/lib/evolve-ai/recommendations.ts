import type { AgentId } from "./types";

export type AdvisoryProposal = Readonly<{
  agentId: AgentId;
  summary: string;
  actions: readonly string[];
  assumptions: readonly string[];
  evidenceRefs: readonly string[];
  requiresApproval: true;
  executed: false;
}>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function strings(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 10 || !value.every(item => typeof item === "string" && item.length <= 500)) {
    throw new Error("Invalid proposal fields");
  }
  return value;
}
/** Validate untrusted model output. This function does not grant permissions. */
export function parseAdvisoryProposal(raw: string, agentId: AgentId, evidenceRefs: readonly string[]): AdvisoryProposal {
  if (raw.length > 20000) throw new Error("Proposal too large");
  const value: unknown = JSON.parse(raw);
  if (!isRecord(value) || typeof value.summary !== "string" || value.summary.length > 1000 || !value.summary.trim()) throw new Error("Invalid proposal");
  const actions = strings(value.actions);
  const assumptions = strings(value.assumptions);
  return { agentId, summary: value.summary, actions, assumptions, evidenceRefs, requiresApproval: true, executed: false };
}
