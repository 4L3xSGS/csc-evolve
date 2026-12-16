export const DIMENSIONS = ["D01", "D02", "D03", "D04"] as const;
export type DimensionId = typeof DIMENSIONS[number];
export type CriterionResult =
  | { id: string; status: "scored"; score: number }
  | { id: string; status: "ne" | "pending" | "contradictory"; score: null }
  | { id: string; status: "na"; score: null; approved: boolean };

export function calculateDimension(criteria: readonly CriterionResult[]) {
  const ids = new Set<string>();
  let applicable = 0, evaluated = 0, sum = 0;
  for (const c of criteria) {
    if (!c || typeof c.id !== "string" || !c.id.trim() || ids.has(c.id)) throw new Error("Invalid or duplicate criterion");
    ids.add(c.id);
    if (c.status !== "scored" && (!["ne", "na", "pending", "contradictory"].includes(c.status) || c.score !== null)) {
      throw new Error("Invalid criterion state");
    }
    if (c.status === "na" && typeof c.approved !== "boolean") throw new Error("Invalid NA approval");
    if (c.status === "na" && c.approved === true) continue;
    applicable++;
    if (c.status === "scored") {
      if (!Number.isInteger(c.score) || c.score < 0 || c.score > 6) throw new Error("Invalid criterion score");
      evaluated++;
      sum += c.score;
    }
  }
  return {
    score: evaluated ? sum / evaluated : null,
    coverage: applicable ? evaluated / applicable : null,
    applicable,
    evaluated,
    complete: applicable > 0 && evaluated === applicable
  };
}

export function calculateRadar(
  criteria: Record<DimensionId, readonly CriterionResult[]>,
  validated: boolean
) {
  if (typeof validated !== "boolean" || !criteria || Object.keys(criteria).length !== DIMENSIONS.length) throw new Error("Invalid radar input");
  const ids = new Set<string>();
  const dimensions = DIMENSIONS.map(id => {
    const values = criteria[id];
    if (!Array.isArray(values)) throw new Error("Missing dimension");
    const dimension = calculateDimension(values);
    for (const criterion of values) {
      if (ids.has(criterion.id)) throw new Error("Criterion repeated across dimensions");
      ids.add(criterion.id);
    }
    return { id, ...dimension };
  });
  const complete = dimensions.every(d => d.complete && d.score !== null);
  const maturityIndex = validated && complete
    ? dimensions.reduce((sum, d) => sum + (d.score ?? 0), 0) / DIMENSIONS.length
    : null;
  const applicable = dimensions.reduce((sum, d) => sum + d.applicable, 0);
  const evaluated = dimensions.reduce((sum, d) => sum + d.evaluated, 0);
  return {
    dimensions, complete, maturityIndex,
    normalizedIndex: maturityIndex === null ? null : maturityIndex / 6 * 100,
    coverage: applicable ? evaluated / applicable : null
  };
}

export function maturityGap(score: number | null, target: number | null) {
  for (const value of [score, target]) {
    if (value !== null && (!Number.isFinite(value) || value < 0 || value > 6)) throw new Error("Invalid maturity value");
  }
  return score === null || target === null ? null : target - score;
}
