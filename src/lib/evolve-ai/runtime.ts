import { runAgent } from "./orchestrator";
import type { AgentContext, AgentId, AgentRequest } from "./types";
import type { ModelProvider } from "./provider";

export async function runAdvisoryAgent(id: AgentId, request: AgentRequest, context: AgentContext, provider: ModelProvider, signal?: AbortSignal) {
  const baseline = await runAgent(id, request, context);
  const modelSuggestion = await provider.generate([
    { role: "system", content: "EVOLVE advisory assistant for Execute and Optimize. Return recommendations only. Never claim to have executed external actions." },
    { role: "user", content: JSON.stringify({ agent: id, objective: request.objective, evidenceReferences: request.evidence }) },
  ], signal);
  return { baseline, modelSuggestion, provider: provider.name, externalActionsExecuted: false as const };
}
