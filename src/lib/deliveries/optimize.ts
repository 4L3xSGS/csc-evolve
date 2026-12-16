import {callSyntheticModel} from "../nextdrop-process-designer";
import {check,fields,str} from "./contract";

export type Measurement={metric_id:string;observation_id:string;name:string;unit:string;baseline:string|null;
 value:string;target:string;direction:"increase"|"decrease";source_ref:string;measured_at:Date;target_met:boolean};
type Strategy="measure"|"investigate"|"preserve"|"pilot";
const strategies:Record<Strategy,string>={
 measure:"Coletar outra medição comparável antes de propor mudança.",
 investigate:"Reabrir o diagnóstico e verificar a causa do desvio com o responsável.",
 preserve:"Preservar o método atual e acompanhar a próxima janela.",
 pilot:"Avaliar um piloto controlado em Execute, com revisão e critério de interrupção.",
};
// The optional loopback classifier sees a synthetic combination of states only.
// It cannot supply measurements, citations, actions, approvals or identifiers.
export async function classify(states:{met:boolean;history:boolean;improves:boolean;tested:boolean},choices:Strategy[],send=fetch){
 const {data,model}=await callSyntheticModel(process.env.EVOLVE_OPTIMIZE_LOCAL_PORT,process.env.EVOLVE_OPTIMIZE_LOCAL_MODEL,{
  name:"optimize_strategy",maxTokens:80,system:"Selecione uma estratégia permitida. Priorize validar desvios sem causa confirmada. Nunca execute ações.",
  input:{...states,choices},schema:{type:"object",properties:{strategy:{type:"string",enum:choices}},required:["strategy"],additionalProperties:false}
 },send);
 fields(data,"strategy");check(choices.includes(data.strategy as Strategy),"Parecer fora do escopo permitido.",409);
 return {strategy:data.strategy as Strategy,model};
}
export async function advise(series:Measurement[],scenario:unknown,assumption:unknown,useModel=false){
 const current=series[0];check(current,"Ainda não há medição válida para esse indicador.",409);
 check(series.every(r=>r.metric_id===current.metric_id&&r.direction===current.direction&&r.unit===current.unit&&
   r.target===current.target&&Number.isFinite(+r.value)&&Number.isFinite(+r.target)&&r.source_ref&&+r.measured_at<=Date.now()),
   "Medições incompatíveis ou futuras.",409);
 check(series.every((r,i)=>!i||+r.measured_at<+series[i-1].measured_at),"Há horários duplicados ou fora de ordem. Verifique as medições.",409);
 const sign=current.direction==="increase"?1:-1;
 const value=+current.value,target=+current.target;
 const fmt=(x:number)=>x.toLocaleString("pt-BR",{maximumFractionDigits:8})+" "+current.unit;
 const steps:{id:string;name:string;result:string}[]=[];
 const prior=series.slice(1), change=prior.length?value-Number(prior[0].value):null;
 const misses=series.filter(r=>!r.target_met).length;
 steps.push({id:"AI-05",name:"Análise de desempenho",result:`Atual ${fmt(value)}. Meta ${fmt(target)}. ${current.target_met?"Meta atingida":"Faltam "+fmt(Math.abs(target-value))}. ${misses} de ${series.length} medições fora da meta. `+
   (change===null?"Série insuficiente para avaliar a evolução.":"Variação desde a anterior de "+fmt(change)+".")});
 let reference:Measurement|null=null;
 if(prior.length){
   reference=prior.reduce((best,r)=>sign*(+r.value-Number(best.value))>0?r:best);
   steps.push({id:"AI-06",name:"Pesquisa de referências",result:`Melhor registro anterior do mesmo indicador nesta janela de ${prior.length} observações anteriores. Fonte ${reference.source_ref}, ${reference.measured_at.toISOString()}.`});
   const gap=(+reference.value-value)*sign;
   steps.push({id:"AI-07",name:"Comparação interna",result:`Referência ${fmt(+reference.value)}. `+
     (gap>0?"Distância até a referência de "+fmt(gap):"Resultado atual igual ou superior à referência")+". Verifique volume e composição antes de atribuir causas."});
 }
 const tested=scenario!==null;let improves=false,reason:string|null=null;
 if(tested){
  check(typeof scenario==="number"&&Number.isFinite(scenario)&&Math.abs(scenario)<=1e12);
  reason=str(assumption,800);improves=sign*(scenario-value)>0;
  steps.push({id:"AI-08",name:"Oportunidade e simulação",result:`Hipótese de ${fmt(scenario)}. Variação de ${fmt(scenario-value)}. Restariam ${fmt(Math.max(0,sign*(target-scenario)))} para a meta. Premissa declarada pelo analista — ${reason}. Cenário hipotético, sem previsão causal.`});
 }
 const choices:Strategy[]=!prior.length?["measure"]:current.target_met?["preserve","measure"]:["investigate","measure"];
 if(prior.length&&improves&&!current.target_met)choices.push("pilot");
 const {strategy,model}=useModel?await classify({met:current.target_met,history:!!prior.length,improves,tested},choices):{strategy:choices[0],model:null};
 steps.push({id:"AI-09",name:"Estratégia de melhoria",result:strategies[strategy]});
 return {steps,strategy,model,scenario,assumption:reason,measurement:current.observation_id,metric:current.metric_id,
   sources:series.map(r=>({id:r.observation_id,ref:r.source_ref,date:r.measured_at.toISOString(),value:r.value})),
   reference:reference?.observation_id??null};
}
