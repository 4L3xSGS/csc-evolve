import type { Agent } from "./types";
export const agents: Readonly<Record<string, Agent>> = {
  "execute.execution": {
    id: "execute.execution",
    requiredPermission: "ai:execute:read",
    async run(request) {
      return { agentId: this.id, status: "completed", findings: ["Plano preliminar; nenhuma operação externa foi executada."], recommendations: [`Revisar objetivo: ${request.objective}`], evidence: request.evidence, requiresApproval: true };
    },
  },
  "optimize.opportunity": {
    id: "optimize.opportunity",
    requiredPermission: "ai:optimize:read",
    async run(request) {
      return { agentId: this.id, status: "completed", findings: ["Oportunidade ainda não validada por indicadores operacionais."], recommendations: [`Avaliar hipótese de melhoria: ${request.objective}`], evidence: request.evidence, requiresApproval: false };
    },
  },
};
