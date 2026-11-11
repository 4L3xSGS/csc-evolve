import { recommendMethods, type MethodRequest, type MethodId } from "./method-intelligence";

/** Deterministic, non-LLM explanation layer. No side effects or execution authority. */
export function explainMethodDecision(request: MethodRequest) {
  const recommendation = recommendMethods(request);
  const evidence = request.context?.evidenceQuality ?? "unspecified";
  const maturity = request.context?.processMaturity ?? "unspecified";
  const risk = request.context?.operationalRisk ?? "unspecified";
  const urgency = request.context?.timeConstraint ?? "standard";
  const considerations = [
    `Goal: ${request.goal ?? "unclassified"}; complexity: ${request.complexity ?? "unspecified"}.`,
    `Evidence quality: ${evidence}; process maturity: ${maturity}; operational risk: ${risk}; timing: ${urgency}.`,
    request.quantitativeDataAvailable === true ? "Quantitative data reported available; data quality still requires review." : "Comparable quantitative data not confirmed.",
  ];
  const warnings: string[] = [];
  if (risk === "high") warnings.push("High operational risk: require explicit specialist review before acting.");
  if (maturity === "low") warnings.push("Low process maturity: validate applicability and readiness before formalization.");
  if (evidence === "low") warnings.push("Evidence is insufficient for a defensible recommendation.");
  if (recommendation.decision === "request_information") warnings.push("Collect missing evidence or clarify the objective.");
  const justifications: { methodId: MethodId; reason: string }[] = recommendation.selectedMethods.map(methodId => ({
    methodId,
    reason: request.mandatoryMethods?.includes(methodId)
      ? "Mandatory method specified by the requesting governance context; validate the obligation."
      : `Candidate for the declared ${request.goal ?? "unclassified"} goal; selection is provisional.`,
  }));
  return {
    ...recommendation,
    contextSummary: considerations,
    methodJustifications: justifications,
    reviewWarnings: warnings,
    executionAuthorized: false as const,
    engine: "deterministic-baseline" as const,
  };
}
