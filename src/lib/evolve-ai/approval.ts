import type { AdvisoryProposal } from "./recommendations";
export type ApprovalDecision = Readonly<{ reviewerId: string; decision: "approved" | "rejected"; rationale: string; reviewedAt: string }>;
export type ReviewRecord = Readonly<{ proposal: AdvisoryProposal; state: "pending_review" | "approved" | "rejected"; decision?: ApprovalDecision; executed: false }>;
export function submitForReview(proposal: AdvisoryProposal): ReviewRecord {
  return { proposal, state: "pending_review", executed: false };
}
/** A review is not an execution grant; a separate policy-gated executor is required. */
export function reviewProposal(record: ReviewRecord, decision: ApprovalDecision, proposerId: string): ReviewRecord {
  if (record.state !== "pending_review") throw new Error("Proposal already reviewed");
  if (!decision.reviewerId.trim() || decision.reviewerId === proposerId || !decision.rationale.trim()) throw new Error("Invalid reviewer");
  if (!Number.isFinite(Date.parse(decision.reviewedAt))) throw new Error("Invalid review timestamp");
  return { ...record, state: decision.decision === "approved" ? "approved" : "rejected", decision, executed: false };
}
