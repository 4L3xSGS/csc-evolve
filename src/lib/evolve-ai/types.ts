export type AgentId = "execute.execution" | "optimize.opportunity";
export type AgentRequest = Readonly<{ tenantId: string; actorId: string; objective: string; evidence: readonly string[] }>;
export type AgentResult = Readonly<{ agentId: AgentId; status: "completed"; findings: readonly string[]; recommendations: readonly string[]; evidence: readonly string[]; requiresApproval: boolean }>;
export type AgentContext = Readonly<{ tenantId: string; actorId: string; permissions: readonly string[] }>;
export interface Agent { readonly id: AgentId; readonly requiredPermission: string; run(request: AgentRequest): Promise<AgentResult> }
