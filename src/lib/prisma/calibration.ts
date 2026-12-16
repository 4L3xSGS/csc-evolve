// Descriptive agreement for two original assessments. No consensus or stage is inferred.
import { PROCESS_CATALOG } from "./catalog";
import type { Observation } from "./process-assessment";

type Entry = number | Exclude<Observation["status"],"scored">;
function entry(item:Observation|undefined):Entry {
  if(!item)return "ne";
  if(item.status!=="scored")return item.status;
  if(!Number.isInteger(item.score)||item.score<0||item.score>6)throw Error("Invalid calibration score");
  return item.score;
}
function index(items:readonly Observation[]){
  const result=new Map<string,Observation>();
  for(const item of items){
    if(result.has(item.id)||!PROCESS_CATALOG.some(d=>d.criteria.some(c=>c.id===item.id)))
      throw Error("Invalid calibration criteria");
    result.set(item.id,item);
  }
  return result;
}

export function compareAssessors(left:readonly Observation[],right:readonly Observation[]){
  const a=index(left),b=index(right);
  const criteria=PROCESS_CATALOG.flatMap(d=>d.criteria.map(c=>{
    const x=a.get(c.id),y=b.get(c.id);
    const first=entry(x),second=entry(y);
    const distance=typeof first==="number"&&typeof second==="number"?Math.abs(first-second):null;
    const differentSources=x?.status==="scored"&&y?.status==="scored" &&
      (x.evidenceIds.length!==y.evidenceIds.length||x.evidenceIds.some(ref=>!y.evidenceIds.includes(ref)));
    return {id:c.id,dimension:d.id,name:c.name,first,second,distance,differentSources,
      stateMismatch:distance===null&&first!==second};
  }));
  const paired=criteria.filter(row=>row.distance!==null).length;
  const exact=criteria.filter(row=>row.distance===0).length;
  const large=criteria.filter(row=>row.distance!==null&&row.distance>=2).length;
  const differentStates=criteria.filter(row=>row.stateMismatch).length;
  const neNa=criteria.filter(row=>row.stateMismatch&&
    [row.first,row.second].some(v=>v==="ne"||v==="na")).length;
  return {criteria,paired,exact,agreement:paired?exact/paired:null,large,differentStates,neNa};
}
