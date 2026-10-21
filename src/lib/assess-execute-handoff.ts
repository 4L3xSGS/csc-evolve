/** Deterministic ASSESS-to-EXECUTE planning contract. Reference-only, no side effects. */
import { NEXTDROP_REFERENCE, requiredOnTimeImprovements } from "./assess-reference";
export type ApprovalState = "proposed" | "approved" | "rejected";
export type AgentRole = "orchestrator" | "process" | "logistics" | "data" | "risk" | "benefits" | "change";
export interface ExecuteInitiative {
  id: string; title: string; priority: "P0" | "P1" | "P2";
  dayStart: number; dayEnd: number; owner: string; agents: readonly AgentRole[];
  acceptance: string; evidenceRequired: readonly string[]; approval: ApprovalState;
  spendingAuthorized: false; executionStatus: "reference-proposal";
}
export const NEXTDROP_EXECUTE_PLAN: readonly ExecuteInitiative[] = [
  {id:"ND-01",title:"Validar capacidade e janelas de corte",priority:"P0",dayStart:1,dayEnd:15,owner:"Gerente do galpão",agents:["logistics","data","process"],acceptance:"Taxa por linha e turno, distribuição horária e backlog medidos",evidenceRequired:["amostra de eventos de chegada","capacidade por linha","corte 06h"],approval:"proposed",spendingAuthorized:false,executionStatus:"reference-proposal"},
  {id:"ND-02",title:"Conferência e cadeia de custódia por pacote",priority:"P0",dayStart:1,dayEnd:30,owner:"Gerente do galpão",agents:["process","data","risk","change"],acceptance:"Piloto concilia IDs de pré-alerta com leitura física e divergências",evidenceRequired:["pré-alertas","log de leitura","registro de divergência"],approval:"proposed",spendingAuthorized:false,executionStatus:"reference-proposal"},
  {id:"ND-03",title:"Regras de roteirização e contingência",priority:"P0",dayStart:1,dayEnd:30,owner:"Supervisor de frota",agents:["logistics","process","risk"],acceptance:"Regras documentadas e planejamento reproduzível sem coordenador titular",evidenceRequired:["rotas amostradas","restrições de veículos","teste de substituição"],approval:"proposed",spendingAuthorized:false,executionStatus:"reference-proposal"},
  {id:"ND-04",title:"Saneamento de exceções e reentregas",priority:"P0",dayStart:1,dayEnd:30,owner:"Supervisor de frota",agents:["process","risk","data"],acceptance:"Reentrega exige classificação de causa e tratamento definido",evidenceRequired:["motivos de falha","histórico de tentativas"],approval:"proposed",spendingAuthorized:false,executionStatus:"reference-proposal"},
  {id:"ND-05",title:"Piloto de eventos e visibilidade SAC para A+B",priority:"P1",dayStart:16,dayEnd:45,owner:"Liderança do piloto",agents:["orchestrator","data","process","change"],acceptance:"Eventos rastreáveis e SLA medido por contrato",evidenceRequired:["eventos por pacote","regras de SLA","validação SAC"],approval:"proposed",spendingAuthorized:false,executionStatus:"reference-proposal"},
  {id:"ND-06",title:"Estabilização e decisão de escala",priority:"P1",dayStart:46,dayEnd:90,owner:"COO",agents:["orchestrator","benefits","risk","change"],acceptance:"Revisão de resultados, riscos, custos e aprovação humana de escala",evidenceRequired:["baseline e pós-piloto","custos verificados","aceite executivo"],approval:"proposed",spendingAuthorized:false,executionStatus:"reference-proposal"}
];
export const NEXTDROP_TARGET_GAP_AVERAGE = requiredOnTimeImprovements(NEXTDROP_REFERENCE.volume.criticalAverageDaily,NEXTDROP_REFERENCE.sla.criticalActual,NEXTDROP_REFERENCE.sla.criticalTarget);
export function canExecute(initiative: ExecuteInitiative, evidenceIds: readonly string[]): boolean {
  return initiative.approval==="approved" && initiative.evidenceRequired.every(e=>evidenceIds.includes(e));
}
export function canSpend(_initiative: ExecuteInitiative): false { return false; }
