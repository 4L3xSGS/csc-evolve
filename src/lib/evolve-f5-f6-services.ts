/** F5/F6 decision support only. No autonomous execution or fabricated observations. */
import { metricDeviation, type MetricDefinition, type MetricObservation, type EvolveScope } from "./evolve-lifecycle";
export interface OptimizationInput {
 scope: EvolveScope; metric: MetricDefinition; observation: MetricObservation;
 evidenceRefs: readonly string[]; rationale: string;
}
export type OptimizationResult = { status: "needs_evidence" | "awaiting_human_review" | "blocked"; targetMet: boolean | null; delta: number | null; requiresHumanApproval: true };
const valid = (x: unknown): x is string => typeof x === "string" && x.trim().length > 0 && x.length <= 256;
export function proposeOptimization(input: OptimizationInput): OptimizationResult {
 const blocked: OptimizationResult={status:"blocked",targetMet:null,delta:null,requiresHumanApproval:true};
 if (!input || !input.scope || !input.metric || !input.observation ||
     ![input.scope.tenantId,input.scope.objectiveId,input.scope.actorId,input.rationale].every(valid) ||
     input.metric.tenantId!==input.scope.tenantId || input.metric.objectiveId!==input.scope.objectiveId ||
     !Array.isArray(input.evidenceRefs) || input.evidenceRefs.length>50 || !input.evidenceRefs.every(valid))
   return blocked;
 const result=metricDeviation(input.metric,input.observation);
 if (!result) return blocked;
 return {status:input.evidenceRefs.length===0?"needs_evidence":"awaiting_human_review",
  targetMet:result.targetMet,delta:result.delta,requiresHumanApproval:true};
}
