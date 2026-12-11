import { CALCULATION_VERSION, MODEL_VERSION, PROCESS_CATALOG } from "./catalog";
import { calculateRadar, type CriterionResult, type DimensionId } from "./maturity-radar";

export type Observation =
  | { id: string; status: "scored"; score: number; evidenceIds: readonly string[]; rationale?: string }
  | { id: string; status: "na"; score: null; rationale: string }
  | Extract<CriterionResult, { status: "ne" | "pending" | "contradictory" }>;

/** Authoritative inputs must be bound to the assessment by the authenticated persistence adapter. */
export type TrustedAssessmentReview = Readonly<{
  activeEvidenceIds: ReadonlySet<string>;
  approvedNA: ReadonlySet<string>;
  validated: boolean;
}>;

export function evaluateProcess(observations: readonly Observation[], review: TrustedAssessmentReview) {
  const expected = new Set<string>(PROCESS_CATALOG.flatMap(d => d.criteria.map(c => c.id)));
  const observed = new Map<string, Observation>();
  for (const observation of observations) {
    if (!expected.has(observation.id) || observed.has(observation.id)) throw new Error("Unknown or duplicate PRISMA criterion");
    observed.set(observation.id, observation);
  }
  const applicability: string[] = [];
  const criteria = Object.fromEntries(PROCESS_CATALOG.map(dimension => [dimension.id, dimension.criteria.map(({ id }): CriterionResult => {
    const item = observed.get(id);
    if (item?.status === "na") {
      const approved = Boolean(item.rationale.trim()) && review.approvedNA.has(id);
      if (!approved) applicability.push(id);
      return { id, status: "na", score: null, approved };
    }
    applicability.push(id);
    if (item?.status === "scored") {
      if (!Number.isInteger(item.score) || item.score < 0 || item.score > 6) throw new Error("Invalid criterion score");
      const supported = item.evidenceIds.length > 0 && item.evidenceIds.every(ref => ref.trim() && review.activeEvidenceIds.has(ref));
      return supported ? { id, status: "scored", score: item.score } : { id, status: "ne", score: null };
    }
    return item ?? { id, status: "ne", score: null };
  })])) as Record<DimensionId, CriterionResult[]>;
  const result = calculateRadar(criteria, review.validated);
  return {
    modelVersion: MODEL_VERSION,
    calculationVersion: CALCULATION_VERSION,
    ...result,
    dimensions: result.dimensions.map((dimension, index) => ({
      ...dimension,
      name: PROCESS_CATALOG[index].name,
      criteria: criteria[dimension.id],
      status: dimension.applicable === 0 ? "not_applicable"
        : dimension.score === null ? "no_evidence"
        : !dimension.complete ? "partial"
        : review.validated ? "validated" : "awaiting_validation",
    })),
    applicability,
    axisA: { level: null, status: "pending_calibration" },
    axisB: { level: null, status: "pending_calibration" },
  } as const;
}
