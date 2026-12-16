import {PROCESS_CATALOG} from "./catalog";
import {isId,isUuid} from "./radar-contract";
export const fronts={processos:"Processos",tecnologia:"Tecnologia",capacitacao:"Capacitação"} as const;
export type PlanInput={
  criterionId:string; evidenceRef:string; pain:string; action:string; benefit:string; additionalBenefit:string;
  front:keyof typeof fronts; ai02:{proposalId:string;proposalVersion:number;step:number}|null;
};
export type PlanItem=PlanInput & {id:string;evidenceId:string;ai02State:"not_requested"|"ready"|"awaiting_report"|"stale";advice:string|null};
const known=new Set<string>(PROCESS_CATALOG.flatMap(d=>d.criteria.map(c=>c.id)));
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x);
const only=(x:Record<string,unknown>,keys:string[])=>Object.keys(x).every(k=>keys.includes(k));
const brief=(x:unknown):x is string=>typeof x==="string"&&x.trim().length>0&&x.trim().length<=500;
export function parsePlanInput(x:unknown):PlanInput|null{
 if(!obj(x)||!only(x,["criterionId","evidenceRef","pain","action","benefit","additionalBenefit","front","ai02"])||
    typeof x.criterionId!=="string"||!known.has(x.criterionId)||!isId(x.evidenceRef)||
    !brief(x.pain)||!brief(x.action)||!brief(x.benefit)||typeof x.additionalBenefit!=="string"||x.additionalBenefit.trim().length>500||
    typeof x.front!=="string"||!Object.hasOwn(fronts,x.front))return null;
 let ai02:PlanInput["ai02"]=null;
 if(x.ai02!==null&&x.ai02!==undefined){
  const a=x.ai02;
  if(x.front!=="tecnologia"||!obj(a)||!only(a,["proposalId","proposalVersion","step"])||!isUuid(a.proposalId)||
     typeof a.proposalVersion!=="number"||!Number.isSafeInteger(a.proposalVersion)||a.proposalVersion<2||
     a.proposalVersion>2147483647||typeof a.step!=="number"||!Number.isSafeInteger(a.step)||a.step<1||a.step>12)return null;
  ai02={proposalId:a.proposalId,proposalVersion:a.proposalVersion,step:a.step};
 }
 return {criterionId:x.criterionId,evidenceRef:x.evidenceRef,pain:x.pain.trim(),action:x.action.trim(),benefit:x.benefit.trim(),
  additionalBenefit:x.additionalBenefit.trim(),front:x.front as PlanInput["front"],ai02};
}
