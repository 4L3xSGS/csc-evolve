import type { AdvisoryProposal } from "./recommendations";
import type { RetrievedExcerpt } from "./retrieval";
export type QualityResult = Readonly<{ accepted: boolean; issues: readonly string[]; evidenceIds: readonly string[] }>;
/** Structural citation check only. Never claims semantic factual verification. */
export function assessRecommendation(proposal: AdvisoryProposal, evidence: readonly RetrievedExcerpt[]): QualityResult {
 const ids = new Set(evidence.map(item => item.id));
 const issues: string[] = [];
 if (!proposal.summary.trim() || !proposal.actions.length) issues.push("incomplete_proposal");
 if (!proposal.evidenceRefs.length) issues.push("no_evidence_cited");
 if (proposal.evidenceRefs.some(id => !ids.has(id))) issues.push("unretrieved_evidence");
 if (proposal.executed !== false || proposal.requiresApproval !== true) issues.push("unsafe_execution_state");
 return { accepted: issues.length === 0, issues, evidenceIds: [...ids] };
}
