import type { GoalKind, MethodId, MethodRecommendation, MethodRequest } from "./method-intelligence";
import { METHODS, recommendMethods } from "./method-intelligence";

export interface MethodProfile {
  id: MethodId;
  purpose: string;
  prerequisites: string[];
  limitations: string[];
  deliverables: string[];
  estimatedEffort: "low" | "medium" | "high";
}
export const METHOD_PROFILES: readonly MethodProfile[] = [
  { id:"five-whys", purpose:"Explore a focused causal chain", prerequisites:["Problem clearly stated","Participants with process knowledge"], limitations:["Hypotheses require independent validation","Linear reasoning may miss interacting causes"], deliverables:["Causal hypotheses"], estimatedEffort:"low" },
  { id:"ishikawa", purpose:"Organize multiple causal hypotheses", prerequisites:["Cross-functional context"], limitations:["Not proof of causation"], deliverables:["Cause hypothesis map"], estimatedEffort:"medium" },
  { id:"pareto", purpose:"Prioritize by measured frequency or impact", prerequisites:["Comparable categorized observations"], limitations:["Does not establish causal mechanism"], deliverables:["Ranked contributors"], estimatedEffort:"low" },
  { id:"fmea", purpose:"Anticipate failure modes and mitigation", prerequisites:["Defined process scope","Qualified reviewers"], limitations:["Scoring requires calibration and review"], deliverables:["Failure modes and mitigations"], estimatedEffort:"high" },
  { id:"bpmn", purpose:"Represent process behavior and handoffs", prerequisites:["Process boundaries and actors"], limitations:["Diagram alone does not validate operational reality"], deliverables:["Process model"], estimatedEffort:"medium" },
  { id:"pdca", purpose:"Structure an iterative improvement cycle", prerequisites:["Measurable outcome","Owner for follow-up"], limitations:["Needs repeated measurement"], deliverables:["Improvement experiment and review"], estimatedEffort:"medium" }
];
export interface AgentProposal {
  objective: string;
  goal?: GoalKind;
  candidateMethods: MethodId[];
  reasoning: string;
  evidenceReferences: string[];
}
export interface AgentReview {
  status: "accepted_for_human_review" | "rejected";
  recommendation: MethodRecommendation;
  issues: string[];
}
/**
 * Trust boundary: an LLM proposal is untrusted. Never allow it to override
 * mandatory methods, evidence gates or approval requirements.
 * No external actions or model calls are made here.
 */
export function reviewAgentProposal(request: MethodRequest, proposal: AgentProposal): AgentReview {
  const baseline = recommendMethods(request);
  const issues: string[] = [];
  const allowed = new Set(METHODS.map(m=>m.id));
  if (proposal.objective !== request.objective) issues.push("Objective mismatch");
  if (proposal.goal !== request.goal) issues.push("Goal mismatch");
  if (!proposal.reasoning.trim()) issues.push("Missing reasoning");
  if (!Array.isArray(proposal.evidenceReferences)) issues.push("Evidence references must be an array");
  if (!Array.isArray(proposal.candidateMethods) || proposal.candidateMethods.some(id=>!allowed.has(id))) issues.push("Unknown candidate method");
  if (baseline.decision === "request_information") issues.push("Insufficient input evidence");
  const mandatory = request.mandatoryMethods ?? [];
  if (Array.isArray(proposal.candidateMethods) && mandatory.some(id=>!proposal.candidateMethods.includes(id))) issues.push("Mandatory method omitted");
  if (proposal.candidateMethods?.includes("pareto") && request.quantitativeDataAvailable !== true) issues.push("Pareto quantitative evidence prerequisite missing");
  if (issues.length) return {status:"rejected", recommendation:baseline, issues};
  const selected = [...new Set(proposal.candidateMethods)];
  return {
    status:"accepted_for_human_review",
    recommendation:{
      decision:selected.length === 0 ? "no_formal_method" : selected.length === 1 ? "recommend_method" : "combine_methods",
      selectedMethods:selected,
      rationale:proposal.reasoning,
      rejectedAlternatives:METHODS.filter(m=>!selected.includes(m.id)).map(m=>({methodId:m.id,reason:"Not selected in proposal; requires reviewer confirmation."})),
      requiresHumanApproval:true
    },
    issues:[]
  };
}
