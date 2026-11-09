/** F3–F6 domain contracts. Pure, side-effect-free guards; persistence and auth belong to F1 adapters. */
export type EvolvePhase = "assess" | "execute" | "monitor" | "optimize";
export type EvolveStatus = "draft" | "awaiting_approval" | "approved" | "in_progress" | "blocked" | "completed" | "cancelled";
export interface EvolveScope { tenantId: string; objectiveId: string; actorId: string; }
export interface EvidenceRef { id: string; source: string; capturedAt: string; }
export interface EvolveRecord extends EvolveScope {
  id: string; phase: EvolvePhase; status: EvolveStatus; version: number; evidenceRefs: readonly string[];
}
export interface ActionPlan extends EvolveRecord {
  phase: "execute"; ownerId: string; description: string; dueAt: string | null; dependsOn: readonly string[];
}
export interface MetricDefinition extends EvolveScope {
  id: string; unit: string; baseline: number | null; target: number; direction: "increase" | "decrease";
}
export interface MetricObservation extends EvolveScope {
  metricId: string; value: number; measuredAt: string; sourceRef: string;
}
export interface OptimizationProposal extends EvolveRecord {
  phase: "optimize"; rationale: string; proposedNextObjectiveId: string | null;
}
export type TransitionResult = { allowed: true; next: EvolveStatus } | { allowed: false; reason: string };
const transitions: Record<EvolveStatus, readonly EvolveStatus[]> = {
  draft: ["awaiting_approval", "cancelled"],
  awaiting_approval: ["approved", "draft", "cancelled"],
  approved: ["in_progress", "cancelled"],
  in_progress: ["blocked", "completed", "cancelled"],
  blocked: ["in_progress", "cancelled"],
  completed: [], cancelled: [],
};
const validId = (x: unknown): x is string => typeof x === "string" && x.trim().length > 0 && x.length <= 256;
export function validateScope(scope: EvolveScope, authenticated: EvolveScope): boolean {
  return !!scope && !!authenticated && validId(scope.tenantId) && validId(scope.objectiveId) &&
    validId(scope.actorId) && scope.tenantId === authenticated.tenantId &&
    scope.objectiveId === authenticated.objectiveId && scope.actorId === authenticated.actorId;
}
export function transitionRecord(record: EvolveRecord, next: EvolveStatus, authenticated: EvolveScope, humanApproved: boolean): TransitionResult {
  if (!record || !validateScope(record, authenticated) || !Number.isSafeInteger(record.version) || record.version < 1)
    return { allowed: false, reason: "Invalid or unauthorized record" };
  if (!Object.prototype.hasOwnProperty.call(transitions, record.status) || !transitions[record.status].includes(next))
    return { allowed: false, reason: "Invalid state transition" };
  if ((next === "approved" || next === "in_progress" || next === "completed") && !humanApproved)
    return { allowed: false, reason: "Human approval required" };
  return { allowed: true, next };
}
export function metricDeviation(metric: MetricDefinition, observation: MetricObservation): { delta: number; targetMet: boolean } | null {
  if (!metric || !observation || metric.tenantId !== observation.tenantId ||
      metric.objectiveId !== observation.objectiveId || metric.id !== observation.metricId ||
      !Number.isFinite(metric.target) || !Number.isFinite(observation.value) ||
      !["increase", "decrease"].includes(metric.direction) || !validId(observation.sourceRef)) return null;
  return { delta: observation.value - metric.target,
    targetMet: metric.direction === "increase" ? observation.value >= metric.target : observation.value <= metric.target };
}
