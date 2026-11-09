import { transitionRecord, metricDeviation, type EvolveRecord, type EvolveScope, type MetricDefinition, type MetricObservation } from "./evolve-lifecycle";
import { prepareAssessDiagnostic, type AssessDiagnosticRequest } from "./assess-agent-flow";

export interface AssessServiceInput {
  scope: EvolveScope;
  authenticated: EvolveScope;
  diagnostic: AssessDiagnosticRequest;
}
export function assessCase(input: AssessServiceInput) {
  if (!input || input.scope.tenantId !== input.authenticated.tenantId ||
      input.scope.objectiveId !== input.authenticated.objectiveId ||
      input.scope.actorId !== input.authenticated.actorId ||
      input.diagnostic.tenantId !== input.scope.tenantId ||
      input.diagnostic.objectiveId !== input.scope.objectiveId ||
      input.diagnostic.authenticatedTenantId !== input.authenticated.tenantId)
    return { status: "blocked" as const, reason: "Unauthorized scope" };
  return prepareAssessDiagnostic(input.diagnostic);
}
export interface ExecuteActionInput {
  record: EvolveRecord;
  authenticated: EvolveScope;
  next: EvolveRecord["status"];
  approvedByHuman: boolean;
}
export function executeAction(input: ExecuteActionInput) {
  return transitionRecord(input.record, input.next, input.authenticated, input.approvedByHuman);
}
export function monitorMetric(definition: MetricDefinition, observation: MetricObservation) {
  return metricDeviation(definition, observation);
}
