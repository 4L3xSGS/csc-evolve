import {check,fields,str,type Product} from "./contract";
import {management,operational,complements,PROFILE_VERSION,type Axis,type Finding,type Profile,type RaciRow} from "../prisma/framework";

const optional=(v:unknown,max=600)=>v===undefined||v===""?"":str(v,max);
function source(id:unknown,allowed:Set<string>){
 const key=str(id,520);
 check(allowed.has(key),"Vincule uma evidência ativa do próprio caso.",409);return key;
}
function axis(raw:unknown,levels:readonly (readonly string[])[],allowed:Set<string>):Axis{
 fields(raw,"level source reason");
 const level=str(raw.level);
 if(level==="NE"){
  check(!raw.source,"Uma leitura NE deve permanecer sem fonte de classificação.");
  return {level,source:"",reason:optional(raw.reason)};
 }
 check(levels.some(x=>x[0]===level),"Nível fora da régua do eixo.");
 return {level,source:source(raw.source,allowed),reason:str(raw.reason,800)};
}
function finding(raw:unknown,allowed:Set<string>):Finding{
 fields(raw,"id value required reason source measure limit gap action owner due");
 const id=str(raw.id),value=raw.value;
 check(complements.some(c=>c.id===id)&&typeof raw.required==="boolean","Critério ou aplicabilidade inválida.");
 check(value==="NE"||value==="NA"||(typeof value==="number"&&Number.isInteger(value)&&value>=0&&value<=6),"Use 0 a 6, NE ou NA.");
 const numeric=typeof value==="number";
 const reason=value==="NE"?optional(raw.reason):str(raw.reason,800);
 check(numeric||!raw.source,"Separe critério pontuado de NE e NA.");
 const row:Finding={id,value,reason,source:numeric?source(raw.source,allowed):"",required:raw.required,
  limit:optional(raw.limit),gap:optional(raw.gap),action:optional(raw.action),owner:optional(raw.owner,200),due:optional(raw.due,10)};
 if(row.action||row.owner||row.due)check(row.action&&row.owner&&/^\d{4}-\d{2}-\d{2}$/.test(row.due)&&
  Number.isFinite(Date.parse(row.due))&&new Date(row.due).toISOString().slice(0,10)===row.due,"Informe ação, responsável e data válida.");
 if(raw.measure!==undefined){
  fields(raw.measure,"numerator denominator unit");
  const {numerator,denominator,unit}=raw.measure;
  check(numeric&&typeof numerator==="number"&&Number.isFinite(numerator)&&typeof denominator==="number"&&
    Number.isFinite(denominator)&&denominator>0,"Informe uma medida completa com denominador positivo.");
  row.measure={numerator,denominator,unit:str(unit,60)};
 }
 return row;
}
function profile(raw:unknown,allowed:Set<string>):Profile{
 fields(raw,"version universe sample minimum criteria a b target supervision");
 check(raw.version===PROFILE_VERSION,"Versão do perfil incompatível. Atualize a página.",409);
 check(Array.isArray(raw.criteria)&&raw.criteria.length===complements.length,"Inclua as doze rubricas complementares, usando NE se necessário.");
 const criteria=raw.criteria.map(item=>finding(item,allowed));
 check(new Set(criteria.map(c=>c.id)).size===complements.length,"Há critérios repetidos.");
 const a=axis(raw.a,management,allowed),b=axis(raw.b,operational,allowed);
 const minimum=raw.minimum;
 check(minimum===null||typeof minimum==="number"&&Number.isFinite(minimum)&&minimum>=0&&minimum<=100,"A cobertura deve estar entre 0 e 100%.");
 let target:Profile["target"]=null;
 if(raw.target!==null){
  fields(raw.target,"level value risk mandate");
  const level=str(raw.target.level);
  check(operational.some(x=>x[0]===level),"Alvo operacional inválido.");
  target={level,value:str(raw.target.value,600),risk:str(raw.target.risk,600),mandate:str(raw.target.mandate,600)};
 }
 const supervision=optional(raw.supervision,800);
 if(b.level==="B4"||target?.level==="B4")check(supervision,"Descreva limites, supervisão e intervenção humana para B4.");
 return {version:PROFILE_VERSION,universe:str(raw.universe,600),sample:str(raw.sample,600),minimum,criteria,a,b,target,supervision};
}
const normalize=(v:string)=>v.normalize("NFKC").replace(/\s+/g," ").toLocaleLowerCase("pt-BR");
function roles(raw:unknown,required=false){
 check(Array.isArray(raw)&&raw.length<=(required?20:30)&&(!required||raw.length),"Indique ao menos um executor R.");
 const list=raw.map(x=>str(x,120));
 check(list.every(x=>!/[;,\n]/.test(x))&&new Set(list.map(normalize)).size===list.length,"Separe os papéis e remova repetições.");
 return list;
}
function raci(raw:unknown,allowed:Set<string>):RaciRow[]{
 check(Array.isArray(raw)&&raw.length>0&&raw.length<=30,"Registre de uma a trinta atividades.");
 const rows=raw.map(item=>{
  fields(item,"activity r a c i source");
  const a=str(item.a,120);
  check(!/[;,\n]/.test(a),"Informe um único A por atividade.");
  const r=roles(item.r,true),c=roles(item.c??[]),i=roles(item.i??[]),activity=str(item.activity,240);
  return {activity,r,a,c,i,source:source(item.source,allowed)};
 });
 check(new Set(rows.map(x=>normalize(x.activity))).size===rows.length,"Diferencie as atividades da RACI.");
 return rows;
}
export function supplemental(code:Product,data:{profile?:unknown;raci?:unknown},refs:{id:string}[]){
 const allowed=new Set(refs.map(x=>x.id));
 const extra:{profile?:Profile;raci?:RaciRow[]}={};
 if(data.profile!==undefined){
  check(code==="A03","O perfil complementar pertence ao A03.");
  extra.profile=profile(data.profile,allowed);
 }
 if(data.raci!==undefined){
  check(["A02","A03","A06"].includes(code),"Produto incompatível com a RACI.");
  extra.raci=raci(data.raci,allowed);
 }
 return extra;
}
