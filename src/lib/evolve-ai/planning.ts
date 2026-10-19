import { profiles } from "./agent-profiles";
import type { AgentId } from "./types";
export type PlanStep = Readonly<{ id: string; description: string; tool: string | null; requiresApproval: boolean }>;
export type AgentPlan = Readonly<{ agentId: AgentId; objective: string; steps: readonly PlanStep[]; status: "proposed"; executed: false }>;
export function buildReviewablePlan(agentId: AgentId, objective: string, steps: readonly PlanStep[]): AgentPlan {
  const profile = profiles[agentId];
  if (!profile || !objective.trim() || objective.length > 2000 || steps.length < 1 || steps.length > profile.maxPlanSteps) throw new Error("Invalid plan");
  const seen = new Set<string>();
  for (const step of steps) {
    if (!step.id.trim() || seen.has(step.id) || !step.description.trim() || step.description.length > 500) throw new Error("Invalid step");
    seen.add(step.id);
    if (step.tool !== null && !profile.permittedTools.includes(step.tool)) throw new Error("Tool not permitted");
    if (!step.requiresApproval) throw new Error("Human review required");
  }
  return { agentId, objective, steps, status: "proposed", executed: false };
}
