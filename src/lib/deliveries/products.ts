import {coverage,complements,management,operational,pillars,guidance,position,reading,type Profile,type RaciRow} from "../prisma/framework";
import {utils,write} from "xlsx";
import {PROCESS_CATALOG} from "../prisma/catalog";
import type {createPrismaStore} from "../prisma/radar-postgres";
import {products,cents,type Product,type Download} from "./contract";
export type Radar=Awaited<ReturnType<ReturnType<typeof createPrismaStore>["radar"]>>;
export type Packet={code:Product;entries:string[][];refs:{id:string;ref:string}[];radar:Radar|null;profile?:Profile;raci?:RaciRow[]};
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
  const {profile,raci}=v.payload;
  if(profile){
   const {a,b,target,criteria}=profile;
   const summary=coverage(criteria.map(x=>({...x,approvedNA:true})));
   rows.push([],["PRISMA EVOLVE","Perfil complementar em calibração",profile.version],
    ["Pilar do IMP",pillars[0].name],
    ["Universo",profile.universe,"Amostra",profile.sample],
    ["Eixo","Leitura declarada","Fundamento","ID da evidência","Nível ou estágio"],
    ["Gestão",a.level,a.reason,a.source,management.find(x=>x[0]===a.level)?.[1]??"Sem evidência"],
    ["Inteligência operacional",b.level,b.reason,b.source,operational.find(x=>x[0]===b.level)?.[1]??"Sem evidência"],
    ["Par exploratório",position(a.level,b.level)??"Fora da matriz",reading(a.level,b.level)],
    ["Alvo B",target?.level??"Sem alvo","Valor",target?.value??null,"Risco",target?.risk??null,"Alçada",target?.mandate??null],
    ["Supervisão e intervenção",profile.supervision],
    ["Cobertura complementar",summary.coverage,"Mínimo declarado (%)",profile.minimum,"Pontuados",summary.scored,"Aplicáveis",summary.applicable],
    ["Critério","Nome","Nota ou estado","Âncora","Justificativa","ID da fonte","Obrigatório","Numerador","Denominador","Unidade","Limitação","Lacuna","Ação","Responsável","Prazo","Pilar","Dimensão"]);
   for(const c of criteria){
    const descriptor=complements.find(x=>x.id===c.id)!;
    const pillar=pillars.find(p=>p.dimensions.some(d=>d.criteria.includes(descriptor)))!;
    const dimension=pillar.dimensions.find(d=>d.criteria.includes(descriptor))!;
    rows.push([c.id,descriptor.name,c.value,typeof c.value==="number"?descriptor.anchors[c.value]:null,
     c.reason,c.source,c.required?"Sim":"Não",c.measure?.numerator??null,c.measure?.denominator??null,c.measure?.unit??null,
     c.limit,c.gap,c.action,c.owner,c.due,pillar.name,dimension.id+" · "+dimension.name]);
   }
   for(const advice of guidance(profile,raci??[],true))rows.push(["Sugestão para análise",advice]);
  }
  if(raci){
   rows.push([],["Matriz RACI","Papéis declarados, sem concessão de acesso"],
    ["Atividade","R · Executa","A · Responde e aprova","C · Consultado","I · Informado","ID da fonte"]);
   for(const line of raci)rows.push([line.activity,line.r.join(", "),line.a,line.c.join(", "),line.i.join(", "),line.source]);
  }
  const sheet=utils.aoa_to_sheet(rows);sheet["!cols"]=[34,48,38,54,54,54,42,32,20,20,32,32,42,26,18,36,46].map(wch=>({wch}));
  utils.book_append_sheet(book,sheet,code);
 }
 return {bytes:new Uint8Array(write(book,{type:"array",bookType:"xlsx",compression:true}) as ArrayBuffer),
  filename:"Assess-"+(versions.length===1?versions[0].payload.code:"A01-A08")+".xlsx",type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"};
}
