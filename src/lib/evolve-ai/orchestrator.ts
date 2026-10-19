import { agents } from "./agents";
import type { AgentContext, AgentId, AgentRequest, AgentResult } from "./types";

export class AgentAccessError extends Error { constructor() { super("Agent access denied"); this.name = "AgentAccessError"; } }
export class AgentInputError extends Error { constructor() { super("Invalid agent request"); this.name = "AgentInputError"; } }

/** Deterministic test foundation. Context must come from verified server-side identity, never the model. */
export async function runAgent(id: AgentId, request: AgentRequest, context: AgentContext): Promise<AgentResult> {
  const agent = agents[id];
  if (!agent || !context.tenantId || !context.actorId || context.tenantId !== request.tenantId || context.actorId !== request.actorId || !context.permissions.includes(agent.requiredPermission)) throw new AgentAccessError();
  if (!request.objective.trim() || request.objective.length > 2000 || request.evidence.length > 30 || request.evidence.some(e => typeof e !== "string" || e.length > 500)) throw new AgentInputError();
  return agent.run(request);
}
