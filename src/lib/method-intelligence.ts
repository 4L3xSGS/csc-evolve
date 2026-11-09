export type MethodId = "five-whys" | "ishikawa" | "pareto" | "fmea" | "bpmn" | "pdca";
export type GoalKind = "causal" | "prioritize" | "risk" | "model" | "improve" | "simple-action";
export type RecommendationDecision = "recommend_method" | "combine_methods" | "no_formal_method" | "request_information";
export interface Method { id: MethodId; label: string; goals: readonly GoalKind[]; requiresQuantitativeData: boolean; }
export interface MethodRequest {
  objective: string;
  goal?: GoalKind;
  quantitativeDataAvailable?: boolean;
  complexity?: "low" | "medium" | "high";
  mandatoryMethods?: readonly MethodId[];
  context?: {
    processMaturity?: "low" | "medium" | "high";
    evidenceQuality?: "low" | "medium" | "high";
    timeConstraint?: "urgent" | "standard";
    operationalRisk?: "low" | "medium" | "high";
  };
}
export interface MethodRecommendation {
  decision: RecommendationDecision;
  selectedMethods: MethodId[];
  rationale: string;
  rejectedAlternatives: { methodId: MethodId; reason: string }[];
  requiresHumanApproval: true;
}
export const METHODS: readonly Method[] = [
  { id: "five-whys", label: "5 Porquês", goals: ["causal"], requiresQuantitativeData: false },
  { id: "ishikawa", label: "Ishikawa", goals: ["causal"], requiresQuantitativeData: false },
  { id: "pareto", label: "Pareto", goals: ["prioritize", "causal"], requiresQuantitativeData: true },
  { id: "fmea", label: "FMEA", goals: ["risk"], requiresQuantitativeData: false },
  { id: "bpmn", label: "BPMN 2.0", goals: ["model"], requiresQuantitativeData: false },
  { id: "pdca", label: "PDCA", goals: ["improve"], requiresQuantitativeData: false },
];
/**
 * Deterministic baseline for future AI recommendations.
 * This is NOT an LLM agent and does not establish causal truth.
 */
export function recommendMethods(request: MethodRequest): MethodRecommendation {
  const mandatory = [...new Set(request.mandatoryMethods ?? [])];
  const invalid = mandatory.filter(id => !METHODS.some(method => method.id === id));
  if (invalid.length) throw new Error("Unknown mandatory method: " + invalid.join(", "));
  const excluded = (selected: readonly MethodId[]) => METHODS.filter(method => !selected.includes(method.id)).map(method => ({methodId: method.id, reason: "Not required for the stated objective or available evidence."}));
  if (!request.objective.trim() || !request.goal) return {decision:"request_information", selectedMethods:mandatory, rationale:"Objective and goal classification are required before a justified selection.", rejectedAlternatives:excluded(mandatory), requiresHumanApproval:true};
  if (request.context?.evidenceQuality === "low" && request.goal !== "simple-action") return {decision:"request_information", selectedMethods:mandatory, rationale:"Evidence quality is low; validate sources and collect reliable evidence before choosing formal methods.", rejectedAlternatives:excluded(mandatory), requiresHumanApproval:true};
  let selected: MethodId[] = [];
  switch (request.goal) {
    case "causal":
      selected = request.complexity === "high" && request.context?.timeConstraint !== "urgent" ? ["ishikawa", "five-whys"] : ["five-whys"];
      break;
    case "prioritize":
      if (request.quantitativeDataAvailable !== true && mandatory.length === 0) return {decision:"request_information", selectedMethods:[], rationale:"Pareto requires comparable quantitative evidence; request data or reassess the approach.", rejectedAlternatives:excluded([]), requiresHumanApproval:true};
      selected = request.quantitativeDataAvailable === true ? ["pareto"] : [];
      break;
    case "risk": selected = ["fmea"]; break;
    case "model": selected = ["bpmn"]; break;
    case "improve": selected = ["pdca"]; break;
    case "simple-action": selected = []; break;
  }
  selected = [...new Set([...mandatory, ...selected])];
  return {
    decision: selected.length === 0 ? "no_formal_method" : selected.length === 1 ? "recommend_method" : "combine_methods",
    selectedMethods:selected,
    rationale: "Provisional rules-based selection; verify context, evidence, regulatory obligations and expected value with a human reviewer.",
    rejectedAlternatives:excluded(selected),
    requiresHumanApproval:true,
  };
}
