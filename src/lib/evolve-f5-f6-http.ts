/** F5/F6 HTTP boundary; identity is server-derived, no browser-controlled tenant. */
import type { F1EvolvePrincipal } from "./evolve-f3-f4-postgres";
import type { MetricDraft, ObservationDraft, OptimizationDraft, OptimizationTrace } from "./evolve-f5-f6-postgres";
export interface MonitorOptimizeHttpDeps {
 authenticate():Promise<F1EvolvePrincipal|null>;
 createMetric(p:F1EvolvePrincipal,d:MetricDraft):Promise<string>;
 recordObservation(p:F1EvolvePrincipal,d:ObservationDraft):Promise<string>;
 proposeOptimization(p:F1EvolvePrincipal,d:OptimizationDraft):Promise<string>;
 traceOptimization(p:F1EvolvePrincipal,id:string):Promise<OptimizationTrace>;
 allowedOrigins:readonly string[];
}
const json=(status:number,payload:Record<string,unknown>)=>new Response(JSON.stringify(payload),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
const valid=(v:unknown):v is string=>typeof v==="string"&&v.trim().length>0&&v.length<=256;
export async function handleMonitorOptimizePost(req:Request,deps:MonitorOptimizeHttpDeps):Promise<Response>{
 if(req.method!=="POST")return json(405,{error:"Method not allowed"});
 if(!deps||!Array.isArray(deps.allowedOrigins)||deps.allowedOrigins.length===0||
  ![deps.authenticate,deps.createMetric,deps.recordObservation,deps.proposeOptimization].every(x=>typeof x==="function"))
  return json(503,{error:"Service unavailable"});
 const origin=req.headers.get("origin");
 if(!origin||!deps.allowedOrigins.includes(origin)||req.headers.get("sec-fetch-site")==="cross-site")
  return json(403,{error:"Origin not authorized"});
 if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))
  return json(415,{error:"JSON required"});
 const declared=Number(req.headers.get("content-length")??0);
 if(!Number.isFinite(declared)||declared>16384)return json(413,{error:"Payload too large"});
 let principal:F1EvolvePrincipal|null;
 try{principal=await deps.authenticate();}catch{return json(401,{error:"Unauthorized"});}
 if(!principal||![principal.tenantId,principal.objectiveId,principal.actorId,principal.auth0Subject].every(valid))
  return json(401,{error:"Unauthorized"});
 let data:unknown;
 try{const raw=await req.text();if(raw.length>16384)return json(413,{error:"Payload too large"});data=JSON.parse(raw);}
 catch{return json(400,{error:"Invalid JSON"});}
 if(!data||typeof data!=="object"||Array.isArray(data))return json(400,{error:"Invalid payload"});
 const p=data as Record<string,unknown>;
 if(["tenantId","objectiveId","actorId","auth0Subject","reviewerId","decision","approved"].some(k=>Object.hasOwn(p,k)))
  return json(403,{error:"Client-controlled identity or decision forbidden"});
 if(!valid(p.id))return json(400,{error:"Invalid id"});
 try{
  if(p.operation==="monitor.metric.create"){
   if(![p.caseId,p.name,p.unit].every(valid)||typeof p.target!=="number"||!Number.isFinite(p.target)||
    !(p.baseline===null||(typeof p.baseline==="number"&&Number.isFinite(p.baseline)))||
    !["increase","decrease"].includes(p.direction as string))return json(400,{error:"Invalid metric"});
   const id=await deps.createMetric(principal,{id:p.id,caseId:p.caseId as string,name:p.name as string,
    unit:p.unit as string,baseline:p.baseline as number|null,target:p.target,direction:p.direction as "increase"|"decrease"});
   return json(201,{id,status:"created"});
  }
  if(p.operation==="monitor.observation.record"){
   if(!valid(p.metricId)||!valid(p.sourceRef)||typeof p.value!=="number"||!Number.isFinite(p.value)||
    !valid(p.measuredAt)||Number.isNaN(Date.parse(p.measuredAt)))return json(400,{error:"Invalid observation"});
   const id=await deps.recordObservation(principal,{id:p.id,metricId:p.metricId,value:p.value,
    sourceRef:p.sourceRef,measuredAt:p.measuredAt});
   return json(201,{id,status:"recorded"});
  }
  if(p.operation==="optimize.trace"){
   if(Object.keys(p).some(k=>!["operation","id"].includes(k)))return json(400,{error:"Invalid trace"});
   return json(200,{trace:await deps.traceOptimization(principal,p.id)});
  }
  if(p.operation==="optimize.proposal.create"){
   if(Object.keys(p).some(k=>!["operation","id","caseId","observationId","rationale"].includes(k))||
      !valid(p.caseId)||!valid(p.observationId)||!valid(p.rationale))return json(400,{error:"Invalid proposal"});
   const id=await deps.proposeOptimization(principal,{id:p.id,caseId:p.caseId,observationId:p.observationId,rationale:p.rationale});
   return json(201,{id,status:"proposed",requiresHumanApproval:true});
  }
  return json(400,{error:"Unknown operation"});
 }catch{return json(403,{error:"Operation denied"});}
}
