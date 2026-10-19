import type { AgentId } from "./types";
export type AgentCapability = Readonly<{ id: AgentId; stage: "execute" | "optimize"; canExecute: false; requiresReview: true }>;
export const agentCapabilities: readonly AgentCapability[] = [
 { id:"execute.execution", stage:"execute", canExecute:false, requiresReview:true },
 { id:"optimize.opportunity", stage:"optimize", canExecute:false, requiresReview:true },
];
export function authorizeAgentCapability(id: AgentId, stage: "execute" | "optimize"): AgentCapability {
 const capability = agentCapabilities.find(item => item.id === id && item.stage === stage);
 if (!capability) throw new Error("Agent capability not allowed");
 return capability;
}
