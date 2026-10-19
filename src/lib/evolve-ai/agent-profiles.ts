import type { AgentId } from "./types";
export type AgentProfile = Readonly<{
  id: AgentId; capability: "execute" | "optimize"; role: string;
  objective: string; permittedTools: readonly string[]; maxPlanSteps: number;
}>;
export const profiles: Readonly<Record<AgentId, AgentProfile>> = {
  "execute.execution": {
    id: "execute.execution", capability: "execute", role: "Process execution planning specialist",
    objective: "Create evidence-aware, human-reviewable process execution plans.",
    permittedTools: ["evidence.read"], maxPlanSteps: 6,
  },
  "optimize.opportunity": {
    id: "optimize.opportunity", capability: "optimize", role: "Process improvement analyst",
    objective: "Identify hypotheses, assumptions, and measurable improvement opportunities.",
    permittedTools: ["evidence.read"], maxPlanSteps: 6,
  },
};
