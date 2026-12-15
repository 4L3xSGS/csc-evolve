import {utils,write} from "xlsx";
import {PROCESS_CATALOG} from "../prisma/catalog";
import type {createPrismaStore} from "../prisma/radar-postgres";
import {products,cents,type Product,type Download} from "./contract";
export type Radar=Awaited<ReturnType<ReturnType<typeof createPrismaStore>["radar"]>>;
export type Packet={code:Product;entries:string[][];refs:{id:string;ref:string}[];radar:Radar|null};
export type Version={id:string;revision:number;author:string;recorded_at:Date;payload:Packet;outcome:"approved"|"returned"|"rejected"|null;
 reviewer:string|null;rationale:string|null;reviewed_at:Date|null};
export function workbook(objective:string,caseId:string,versions:Version[]):Download{
 const book=utils.book_new();
 for(const v of versions){
  const {code,entries,refs,radar:r}=v.payload;
  const rows:(string|number|null)[][]=[
   [code,products[code][0],"Aprovado"],["Objetivo",objective,"Caso",caseId],
   ["Versão",v.revision,"ID",v.id],["Autor",v.author,"Registro UTC",v.recorded_at.toISOString()],
   ["Revisor",v.reviewer,"Decisão UTC",v.reviewed_at?.toISOString()??null],["Parecer",v.rationale],
   ...refs.map(({id,ref})=>["Evidência",id,"Referência",ref]),[],[...products[code].slice(1)],
  ];
  if(code==="A07"){
   rows[rows.length-1].push("Saldo potencial (R$)");
   for(const [name,cost,benefit,...info] of entries){
    const x=cents(cost),y=cents(benefit);rows.push([name,x/100,y/100,...info,(y-x)/100]);
   }
   rows.push(["Valores hipotéticos sujeitos a validação financeira."]);
  }else rows.push(...entries);
  if(r){
   rows.push([],["Avaliação",r.assessmentId,"Versão das metas",r.targetVersion],["Recorte",r.scope,r.periodStart,r.periodEnd],
    ["Rubrica",r.modelVersion,"Cálculo",r.calculationVersion],["IMP",r.maturityIndex,"Cobertura",r.coverage],
    ["Peso igual por dimensão","Média de critérios aplicáveis. NE e NA não recebem zero."],
    ["Dimensão","Resultado","Peso","Meta","Gap","Cobertura"]);
   for(const d of r.dimensions)rows.push([d.name,d.score,1/r.dimensions.length,d.target,d.gap,d.coverage]);
   rows.push([],["Critério","Nome","Nota ou estado","Âncora","Justificativa","Evidências"]);
   for(const d of r.dimensions)for(const c of d.criteria){
    const descriptor=PROCESS_CATALOG.flatMap(x=>[...x.criteria]).find(k=>k.id===c.id);
    rows.push([c.id,descriptor?.name??c.id,c.score??c.status,c.score===null?null:descriptor?.anchors[c.score]??null,
     r.rationaleByCriterion[c.id]??null,(r.evidenceByCriterion[c.id]??[]).join(", ")]);
   }
  }
  const sheet=utils.aoa_to_sheet(rows);sheet["!cols"]=[34,48,38,54,54,54,42,32].map(wch=>({wch}));
  utils.book_append_sheet(book,sheet,code);
 }
 return {bytes:new Uint8Array(write(book,{type:"array",bookType:"xlsx",compression:true}) as ArrayBuffer),
  filename:"Assess-"+(versions.length===1?versions[0].payload.code:"A01-A08")+".xlsx",type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"};
}
