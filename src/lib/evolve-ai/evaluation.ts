import type { AdvisoryProposal } from "./recommendations";
export type Evaluation = Readonly<{ passed: boolean; issues: readonly string[]; grounded: boolean }>;
/** Structural and reference-level evaluation only; not factual verification. */
export function evaluateProposal(proposal: AdvisoryProposal, availableEvidenceRefs: readonly string[]): Evaluation {
  const issues: string[] = [];
  if (!proposal.summary.trim()) issues.push("empty_summary");
  if (proposal.actions.length === 0) issues.push("no_actions");
  if (proposal.actions.some(action => !action.trim())) issues.push("empty_action");
  if (proposal.evidenceRefs.some(ref => !availableEvidenceRefs.includes(ref))) issues.push("unknown_evidence_reference");
  if (proposal.executed !== false || proposal.requiresApproval !== true) issues.push("invalid_execution_gate");
  return { passed: issues.length === 0, issues, grounded: false };
}
