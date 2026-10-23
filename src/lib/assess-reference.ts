/** Fictional reference case for deterministic ASSESS validation. Never tenant production data. */
export type EvidenceStatus = "client-declared" | "derived" | "hypothesis" | "unverified";
export interface AssessMetric { id: string; value: number; unit: string; status: EvidenceStatus; scope: string; note?: string }
export const NEXTDROP_REFERENCE = {
  id: "nextdrop-2026-assess", fictional: true, version: "1.0.0",
  sector: "B2B2C last-mile logistics", interviewRounds: 5,
  volume: { averageDaily: 8500, peakDailyMin: 14000, peakDailyMax: 16000, criticalAverageDaily: 4500, criticalPeakDaily: 9000 },
  sla: { criticalActual: 0.86, criticalTarget: 0.95, otherActual: 0.97 },
  capacity: { reportedPackagesPerHour: 1200, scopeConfirmed: false, peakDeadlineHour: 6 },
  financial: { monthlyRevenueBRL: 2200000, historicalMargin: 0.15, currentMargin: 0.11, investmentCeilingBRL: 350000 },
  evidence: [
    { id: "sla-critical", value: 0.86, unit: "ratio", status: "client-declared", scope: "clients A+B" },
    { id: "sla-other", value: 0.97, unit: "ratio", status: "client-declared", scope: "other 8 clients" },
    { id: "triage-capacity", value: 1200, unit: "packages/hour", status: "unverified", scope: "scope of capacity unknown" }
  ] satisfies AssessMetric[],
  processStages: ["sealed-bag-receipt", "visual-sorting", "manual-route-planning", "unverified-loading", "last-mile-delivery", "automatic-redelivery"],
  strengths: ["structured-leadership", "stable-teams", "formal-onboarding", "electronic-prealerts", "eight-healthy-contracts"],
  risks: ["custody-gaps", "unverified-loading", "route-key-person-dependency", "repeat-redelivery", "peak-capacity-uncertainty"],
  unresolved: ["capacity-scope", "hourly-arrival-distribution", "verified-cost-of-redelivery", "IT-and-SAC-pilot-availability"]
} as const;
export function percentPoints(actual: number, target: number): number { return Math.round((target - actual) * 10000) / 100; }
export function requiredOnTimeImprovements(volume: number, actual: number, target: number): number {
  if (volume < 0 || ![volume, actual, target].every(Number.isFinite) || actual < 0 || target > 1 || actual > 1 || target < 0) throw new Error("invalid SLA inputs");
  return Math.max(0, Math.ceil(volume * (target - actual) - 1e-9));
}
export function capacityScenario(packages: number, ratePerHour: number, windowHours: number) {
  if (![packages, ratePerHour, windowHours].every(Number.isFinite) || packages < 0 || ratePerHour <= 0 || windowHours <= 0) throw new Error("invalid capacity inputs");
  return { requiredRatePerHour: packages / windowHours, processingHoursAtReportedRate: packages / ratePerHour, nominalCapacityWithinWindow: ratePerHour * windowHours, sufficientIfTotalRate: ratePerHour * windowHours >= packages };
}
export function weightedSla(segments: readonly { volume: number; sla: number }[]): number {
  if (!segments.length || segments.some(s=>!Number.isFinite(s.volume)||s.volume<0||!Number.isFinite(s.sla)||s.sla<0||s.sla>1)) throw new Error("invalid segments");
  const total = segments.reduce((s,x)=>s+x.volume,0);
  if (!total) throw new Error("empty volume");
  return segments.reduce((s,x)=>s+x.volume*x.sla,0)/total;
}
export function marginDifferenceBRL(revenue: number, historical: number, current: number): number {
  if (![revenue,historical,current].every(Number.isFinite)||revenue<0||historical<0||historical>1||current<0||current>1) throw new Error("invalid margin inputs");
  return revenue*(historical-current);
}
export const NEXTDROP_ASSESS_OUTPUTS = [
  "executive-diagnostic", "as-is-process-map", "multidimensional-maturity",
  "risk-control-matrix", "prioritized-opportunities", "90-day-roadmap",
  "conditional-business-case", "evidence-validation-plan"
] as const;
