/** Contract for the protected Monitor initiative summary.
 * FastAPI serializes Decimal benefits as decimal strings by default.
 * Preserve the wire representation to avoid rounding monetary values.
 */
export type InitiativeSummary = {
  total: number;
  proposed: number;
  approved: number;
  in_progress: number;
  completed: number;
  cancelled: number;
  expected_benefit: string;
  realized_benefit: string;
};

const countFields = ["total", "proposed", "approved", "in_progress", "completed", "cancelled"] as const;
const benefitFields = ["expected_benefit", "realized_benefit"] as const;

/** Accept a nonnegative canonical decimal string without exponent notation. */
export function isDecimalAmount(value: unknown): value is string {
  return typeof value === "string" && /^(?:0|[1-9][0-9]*)(?:\\.[0-9]+)?$/.test(value);
}

export function isInitiativeSummary(value: unknown): value is InitiativeSummary {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  if (!countFields.every(key => typeof record[key] === "number" &&
      Number.isSafeInteger(record[key]) && (record[key] as number) >= 0)) return false;
  if (!benefitFields.every(key => isDecimalAmount(record[key]))) return false;
  return countFields.slice(1).reduce((sum, key) => sum + (record[key] as number), 0) === record.total;
}
