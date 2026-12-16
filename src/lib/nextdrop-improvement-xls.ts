/** Read-only export for the reviewed NextDrop pilot. No model call or write. */
import {utils,write} from "xlsx";
import type {AutomationArchitecture} from "./nextdrop-automation-architect";

const fronts=["Processos","Tecnologia","Capacitação"] as const;
type Front=typeof fronts[number];
type Line={action:string;pain:string;benefit:string;additional:string;front:Front;status:string};
const subject={
 "nextdrop-demo-capacidade":"Não se sabe se 1.200 pacotes/hora se aplica a uma linha, turno ou galpão.",
 "nextdrop-demo-piloto":"Ainda não foi demonstrado se filas e leituras no piloto A+B podem ser acompanhadas sem interromper a operação.",
 "nextdrop-demo-sla":"O SLA do diagnóstico é de 86% ante meta de 95%; os recortes precisam ser comparáveis."
} as const;
const capacity:Line={action:"Medir o volume por linha e turno e confirmar a unidade e o escopo da capacidade.",
 pain:subject["nextdrop-demo-capacidade"],benefit:"Reduzir o risco de dimensionar ou investir com premissa incorreta.",
 additional:"Criar uma referência por turno para futuros testes.",front:"Processos",status:"Validar antes de automatizar"};
const collection:Line={action:"Testar a coleta de leituras e filas dos clientes A+B em paralelo ao fluxo atual.",
 pain:subject["nextdrop-demo-piloto"],benefit:"Melhorar a visibilidade de filas e leituras sem mudar a operação.",
 additional:"Facilitar a conferência de perdas, duplicidades e divergências.",front:"Tecnologia",status:"Teste proposto"};
const alert:Line={action:"Simular alertas de desvio de SLA com dados históricos comparáveis.",
 pain:subject["nextdrop-demo-sla"],benefit:"Sinalizar desvios mais cedo para revisão humana.",
 additional:"Medir a utilidade dos alertas e identificar falsos positivos antes de ativá-los.",front:"Tecnologia",status:"Simulação proposta"};

function interpret(step:AutomationArchitecture["steps"][number]):Line{
 const ref=step.evidenceRef;
 if(ref==="nextdrop-demo-capacidade"&&["manual","adiar"].includes(step.choice)) return capacity;
 if(ref==="nextdrop-demo-piloto"&&step.choice==="coleta") return collection;
 if(ref==="nextdrop-demo-sla"&&step.choice==="alerta")return alert;
 const pain=ref&&Object.hasOwn(subject,ref)?subject[ref as keyof typeof subject]:"Dor ainda não comprovada por fonte suficiente.";
 return {action:step.choice==="manual"?"Validar manualmente a etapa com a área responsável.":"Levantar evidência e reavaliar a etapa antes de definir uma melhoria.",
  pain,benefit:"Evitar uma intervenção sem validação suficiente.",additional:"Benefício operacional ainda não estimado.",
  front:"Processos",status:"A validar"};
}

const header=["ID","Ação de melhoria","Dor tratada","Benefício esperado","Benefícios adicionais esperados","Frente principal",
 "Situação","Etapa da proposta","Evidência","Pré-requisito","Como verificar","Contingência","Pendência do parecer"];
export function buildImprovementWorkbook(proposalId:string,report:AutomationArchitecture):Uint8Array{
 const context=[
  ["Plano de ação de melhorias","EVOLVE · AI-02"],
  ["Escopo","NextDrop fictício · piloto de Execute"],
  ["Proposta",proposalId],["Versão aprovada do desenho",report.approvedVersion],["Versão avaliada no parecer",report.qualityVersion],
  ["Situação","Rascunho para revisão humana. Nenhuma ação está autorizada."],
  ["Como ler","Benefícios são hipóteses a validar, não ganhos comprovados. Uma ação pode depender de outras frentes."],
  ["Processos","Ajustar fluxo, regras, rotinas ou responsabilidades."],
  ["Tecnologia","Avaliar integração, dados, alertas ou automação."],
  ["Capacitação","Orientar ou preparar pessoas para uma prática ou mudança. Só aparece no plano quando há suporte no escopo."],
  ["Rastreabilidade","Consulte Verificação e evidências pelo ID. Os IDs com final C são apoios condicionais."]
 ];
 const actions:(string|number)[][]=[header];
 for(const item of report.steps){
  const row=interpret(item),id="ND-M"+item.step;
  const ref=item.evidenceRef??"Sem fonte suficiente";
  actions.push([id,row.action,row.pain,row.benefit,row.additional,row.front,row.status,item.action,ref,
   item.prerequisite,item.verification,item.fallback,item.reviewCheck]);
  // Training is a conditional complementary action for shadow data collection, not an invented skill gap.
  if(item.choice==="coleta"&&item.evidenceRef==="nextdrop-demo-piloto")
   actions.push([id+"C","Orientar os participantes do piloto A+B a registrar divergências e encaminhá-las no fim do turno.",
    "Leituras divergentes podem passar sem registro durante o teste (risco, não lacuna de competência comprovada).",
    "Padronizar o registro das exceções do piloto.","Facilitar a comparação entre coleta manual e experimental.",
    "Capacitação","Apoio condicionado ao piloto",item.action,ref,"Validar a rotina de conferência com Operações.",
    "Conferir se os participantes conseguem registrar e encaminhar uma divergência em exercício curto.",
    "Manter a conferência manual e esclarecer a orientação antes de retomar.","Apoio recomendado; validar a necessidade com a liderança do piloto."]);
 }
 const book=utils.book_new();
 const sheet=utils.aoa_to_sheet(actions.map(row=>row.slice(0,7)));
 sheet["!cols"]=[13,86,88,80,79,19,32].map(wch=>({wch}));
 utils.book_append_sheet(book,sheet,"Plano de melhorias");
 const checks=utils.aoa_to_sheet(actions.map(row=>[row[0],...row.slice(7)]));
 checks["!cols"]=[13,58,32,78,92,86,60].map(wch=>({wch}));
 utils.book_append_sheet(book,checks,"Verificação e evidências");
 const guide=utils.aoa_to_sheet(context);guide["!cols"]=[33,107].map(wch=>({wch}));
 utils.book_append_sheet(book,guide,"Leitura e rastreabilidade");
 // aoa_to_sheet creates typed string cells; strings resembling formulas remain literal text.
 const binary=write(book,{type:"array",bookType:"biff8",bookSST:true}) as ArrayBuffer;
 return new Uint8Array(binary);
}
