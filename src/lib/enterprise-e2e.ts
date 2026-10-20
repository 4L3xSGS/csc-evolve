/** Reference taxonomy; not operational tenant data. */
export const E2E_CATALOG_VERSION = "1.0.0";
export const E2E_DOMAINS = ["commercial","financial","operational","people","assets","innovation","service","governance"] as const;
export type E2EDomain = (typeof E2E_DOMAINS)[number];
export type E2EFlow = Readonly<{id:string;name:string;domain:E2EDomain;startEvent:string;endOutcome:string;status:"reference"}>;
export const E2E_FLOWS: readonly E2EFlow[] = [
  {
    "id": "E2E-01",
    "name": "Lead-to-Cash",
    "domain": "commercial",
    "startEvent": "Oportunidade identificada",
    "endOutcome": "Recebimento conciliado",
    "status": "reference"
  },
  {
    "id": "E2E-02",
    "name": "Source-to-Pay",
    "domain": "financial",
    "startEvent": "Necessidade de aquisição",
    "endOutcome": "Pagamento conciliado",
    "status": "reference"
  },
  {
    "id": "E2E-03",
    "name": "Record-to-Report",
    "domain": "financial",
    "startEvent": "Evento contábil",
    "endOutcome": "Relatório financeiro aprovado",
    "status": "reference"
  },
  {
    "id": "E2E-04",
    "name": "Plan-to-Produce",
    "domain": "operational",
    "startEvent": "Demanda produtiva aprovada",
    "endOutcome": "Produção concluída",
    "status": "reference"
  },
  {
    "id": "E2E-05",
    "name": "Forecast-to-Fulfill",
    "domain": "operational",
    "startEvent": "Previsão de demanda",
    "endOutcome": "Pedido entregue",
    "status": "reference"
  },
  {
    "id": "E2E-06",
    "name": "Hire-to-Retire",
    "domain": "people",
    "startEvent": "Necessidade de pessoal",
    "endOutcome": "Desligamento concluído",
    "status": "reference"
  },
  {
    "id": "E2E-07",
    "name": "Acquire-to-Retire",
    "domain": "assets",
    "startEvent": "Necessidade de ativo",
    "endOutcome": "Ativo desmobilizado",
    "status": "reference"
  },
  {
    "id": "E2E-08",
    "name": "Idea-to-Market",
    "domain": "innovation",
    "startEvent": "Ideia registrada",
    "endOutcome": "Oferta lançada",
    "status": "reference"
  },
  {
    "id": "E2E-09",
    "name": "Request-to-Resolve",
    "domain": "service",
    "startEvent": "Solicitação registrada",
    "endOutcome": "Solicitação resolvida",
    "status": "reference"
  },
  {
    "id": "E2E-10",
    "name": "Treasury-to-Cash",
    "domain": "financial",
    "startEvent": "Necessidade de liquidez",
    "endOutcome": "Posição de caixa conciliada",
    "status": "reference"
  },
  {
    "id": "E2E-11",
    "name": "Risk-to-Compliance",
    "domain": "governance",
    "startEvent": "Risco identificado",
    "endOutcome": "Controle validado",
    "status": "reference"
  },
  {
    "id": "E2E-12",
    "name": "Strategy-to-Execution",
    "domain": "governance",
    "startEvent": "Diretriz estratégica",
    "endOutcome": "Resultado validado",
    "status": "reference"
  }
] as const;
export type ProcessNodeLevel = "macrocycle"|"value-stream"|"process"|"subprocess"|"activity"|"task";
export type ProcessLifecycle = "draft"|"review"|"approved"|"retired";
export interface EnterpriseProcessNode { id:string; tenantId:string; flowId:string; parentId:string|null; level:ProcessNodeLevel; name:string; ownerId:string|null; lifecycle:ProcessLifecycle; version:number; createdAt:string; updatedAt:string; }
export interface ProcessRelationship { tenantId:string; sourceNodeId:string; targetNodeId:string; kind:"precedes"|"supplies"|"depends-on"|"controls"; }
export interface ProcessIndicator { id:string;tenantId:string;processNodeId:string;name:string;unit:string;direction:"higher"|"lower"|"target";target:number|null; }
export function validateProcessNode(node:EnterpriseProcessNode, parent?:EnterpriseProcessNode):string[]{const errors:string[]=[];if(!node.id||!node.tenantId||!node.name.trim())errors.push("missing identity");if(!E2E_FLOWS.some(f=>f.id===node.flowId))errors.push("unknown flow");if(!Number.isInteger(node.version)||node.version<1)errors.push("invalid version");if(parent&&(parent.tenantId!==node.tenantId||parent.flowId!==node.flowId||parent.id!==node.parentId))errors.push("invalid parent scope");if(node.parentId===node.id)errors.push("self parent");if(parent){const levels:ProcessNodeLevel[]=["macrocycle","value-stream","process","subprocess","activity","task"];if(levels.indexOf(node.level)!==levels.indexOf(parent.level)+1)errors.push("invalid hierarchy");}if(node.parentId&&!parent)errors.push("parent not provided");if(!node.createdAt||!node.updatedAt)errors.push("missing timestamps");return errors;}
