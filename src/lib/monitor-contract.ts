/** Contract for the protected Monitor initiative summary. */
export type InitiativeSummary = {
  total: number;
  proposed: number;
  approved: number;
  in_progress: number;
  completed: number;
  cancelled: number;
  expected_benefit: number;
  realized_benefit: number;
};

const countFields = ["total", "proposed", "approved", "in_progress", "completed", "cancelled"] as const;
const benefitFields = ["expected_benefit", "realized_benefit"] as const;

export function isInitiativeSummary(value: unknown): value is InitiativeSummary {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  if (!countFields.every(key => typeof record[key] === "number" &&
      Number.isSafeInteger(record[key]) && (record[key] as number) >= 0)) return false;
  if (!benefitFields.every(key => typeof record[key] === "number" &&
      Number.isFinite(record[key]) && (record[key] as number) >= 0)) return false;
  return countFields.slice(1).reduce((sum, key) => sum + (record[key] as number), 0) === record.total;
}
