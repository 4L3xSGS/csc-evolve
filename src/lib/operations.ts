export type ProcessStatus = "Mapeado" | "Em diagnóstico" | "Em transformação" | "Monitorado";
export type ProcessRecord = { id:string; name:string; area:string; owner:string; status:ProcessStatus; maturity:number };
export type InitiativeStatus = "Planejada" | "Em andamento" | "Concluída";
export type Initiative = { id:string; title:string; processId:string; owner:string; status:InitiativeStatus; progress:number; impact:"Alto"|"Médio"|"Baixo" };
export const demoProcesses:ProcessRecord[]=[
{id:"PR-001",name:"Gestão de solicitações",area:"Operações",owner:"Equipe de Processos",status:"Em transformação",maturity:2},
{id:"PR-002",name:"Cadastro de fornecedores",area:"Suprimentos",owner:"Equipe de Suprimentos",status:"Em diagnóstico",maturity:1},
{id:"PR-003",name:"Atendimento interno",area:"Serviços Compartilhados",owner:"Equipe de Atendimento",status:"Monitorado",maturity:3},
{id:"PR-004",name:"Gestão de contratos",area:"Jurídico",owner:"Equipe de Contratos",status:"Mapeado",maturity:1}
];
export const demoInitiatives:Initiative[]=[
{id:"IN-001",title:"Padronizar fluxo de aprovações",processId:"PR-001",owner:"Equipe de Processos",status:"Em andamento",progress:65,impact:"Alto"},
{id:"IN-002",title:"Estruturar cadastro único",processId:"PR-002",owner:"Equipe de Suprimentos",status:"Planejada",progress:10,impact:"Alto"},
{id:"IN-003",title:"Implantar indicadores de SLA",processId:"PR-003",owner:"Equipe de Atendimento",status:"Concluída",progress:100,impact:"Médio"}
];
export const getProcessName=(id:string)=>demoProcesses.find(p=>p.id===id)?.name??"Processo não encontrado";
