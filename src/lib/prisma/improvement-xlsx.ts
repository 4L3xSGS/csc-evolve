import {utils,write} from "xlsx";
import {fronts,type PlanItem} from "./improvement-contract";
export type PlanContext={assessmentId:string;processId:string;scope:string;periodStart:string;periodEnd:string;modelVersion:string;calculationVersion:string};
export function buildPrismaImprovementXlsx(context:PlanContext,items:readonly PlanItem[]){
 const book=utils.book_new();
 const append=(name:string,rows:(string|number|null)[][],widths:number[])=>{
  const sheet=utils.aoa_to_sheet(rows);sheet["!cols"]=widths.map(wch=>({wch}));
  utils.book_append_sheet(book,sheet,name);
 };
 append("Plano de ação",[["ID","Frente","Dor tratada","Ação proposta","Benefício esperado","Benefício adicional","Situação"],
  ...items.map(x=>[x.id,fronts[x.front],x.pain,x.action,x.benefit,x.additionalBenefit,"Proposta para revisão; não executada"])],[39,17,62,66,55,55,44]);
 append("Rastreabilidade",[["ID","Avaliação","Critério","Registro de evidência","Referência","Proposta AI-02","Versão","Etapa","Situação AI-02","Orientação consultiva"],
  ...items.map(x=>[x.id,context.assessmentId,x.criterionId,x.evidenceId,x.evidenceRef,x.ai02?.proposalId??null,x.ai02?.proposalVersion??null,x.ai02?.step??null,
    ({not_requested:"Não encaminhada",ready:"Parecer disponível",awaiting_report:"Aguardando parecer",stale:"Vínculo indisponível"})[x.ai02State],x.advice])],
  [39,39,13,31,31,39,12,9,24,62]);
 append("Contexto",[["PRISMA EVOLVE","Plano de ação de melhorias"],["Avaliação",context.assessmentId],["Processo",context.processId],
  ["Recorte",context.scope],["Início",context.periodStart],["Fim",context.periodEnd],["Catálogo",context.modelVersion],
  ["Cálculo",context.calculationVersion],["Leitura","Benefícios são expectativas a validar. Este arquivo não atribui tarefas nem autoriza execução."]],[26,88]);
 return new Uint8Array(write(book,{type:"array",bookType:"xlsx",compression:true}) as ArrayBuffer);
}
