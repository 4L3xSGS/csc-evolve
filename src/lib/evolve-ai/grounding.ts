import type { AdvisoryProposal } from "./recommendations";
import type { RetrievedExcerpt } from "./retrieval";
export type GroundingReport = Readonly<{ status: "insufficient_evidence" | "requires_human_validation"; missingRefs: readonly string[]; citedSources: readonly string[] }>;
/** Citation existence is not proof of factual support; all claims require human validation. */
export function reviewGrounding(proposal: AdvisoryProposal, excerpts: readonly RetrievedExcerpt[]): GroundingReport {
 const refs = new Map(excerpts.map(item => [item.id,item.source]));
 const missingRefs = proposal.evidenceRefs.filter(ref => !refs.has(ref));
 return { status: missingRefs.length || !proposal.evidenceRefs.length ? "insufficient_evidence" : "requires_human_validation",
  missingRefs, citedSources: [...new Set(proposal.evidenceRefs.map(ref => refs.get(ref)).filter((s):s is string => Boolean(s)))] };
}
