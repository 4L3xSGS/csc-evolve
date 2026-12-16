/** F3/F4 HTTP boundary: no client-supplied identity, strict Origin, fail-closed F1 principal. */
import type { F1EvolvePrincipal, CaseDraft, ActionDraft } from "./evolve-f3-f4-postgres";
export interface EvolveHttpDeps {
 authenticate():Promise<F1EvolvePrincipal|null>;
 createAssessCase(principal:F1EvolvePrincipal,draft:CaseDraft):Promise<string|null>;
 createExecuteAction(principal:F1EvolvePrincipal,draft:ActionDraft):Promise<string|null>;
 allowedOrigins:readonly string[];
}
const json=(status:number,payload:Record<string,unknown>)=>new Response(JSON.stringify(payload),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
const valid=(x:unknown):x is string=>typeof x==="string"&&x.trim().length>0&&x.length<=256;
export async function handleEvolveF3F4Post(request:Request,deps:EvolveHttpDeps):Promise<Response>{
 if(request.method!=="POST")return json(405,{error:"Method not allowed"});
 if(!deps||typeof deps.authenticate!=="function"||typeof deps.createAssessCase!=="function"||
   typeof deps.createExecuteAction!=="function"||!Array.isArray(deps.allowedOrigins)||deps.allowedOrigins.length===0)
   return json(503,{error:"Service unavailable"});
 const origin=request.headers.get("origin");
 if(!origin||!deps.allowedOrigins.includes(origin)||request.headers.get("sec-fetch-site")==="cross-site")
   return json(403,{error:"Origin not authorized"});
 if(!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))
   return json(415,{error:"JSON required"});
 const length=Number(request.headers.get("content-length")??0);
 if(!Number.isFinite(length)||length>16384)return json(413,{error:"Payload too large"});
 let principal:F1EvolvePrincipal|null;
 try{principal=await deps.authenticate();}catch{return json(401,{error:"Unauthorized"});}
 if(!principal||![principal.tenantId,principal.objectiveId,principal.actorId,principal.auth0Subject].every(valid))
   return json(401,{error:"Unauthorized"});
 let data:unknown;
 try{const body=await request.text();if(body.length>16384)return json(413,{error:"Payload too large"});data=JSON.parse(body);}
 catch{return json(400,{error:"Invalid JSON"});}
 if(!data||typeof data!=="object"||Array.isArray(data))return json(400,{error:"Invalid payload"});
 const p=data as Record<string,unknown>;
 if(p.tenantId!==undefined||p.actorId!==undefined||p.auth0Subject!==undefined||p.objectiveId!==undefined)
   return json(403,{error:"Client identity fields forbidden"});
 if(!valid(p.id))return json(400,{error:"Invalid id"});
 try{
  if(p.operation==="assess.create"){
   if(!valid(p.title)||p.title.length>256||(p.sourceOptimizationId!==undefined&&!valid(p.sourceOptimizationId))||
     (p.evidenceRefs!==undefined&&(!Array.isArray(p.evidenceRefs)||p.evidenceRefs.length>50||!p.evidenceRefs.every(valid))))
     return json(400,{error:"Invalid case"});
   const id=await deps.createAssessCase(principal,{id:p.id,title:p.title,sourceOptimizationId:p.sourceOptimizationId as string|undefined,evidenceRefs:p.evidenceRefs as string[]|undefined});
   return id?json(201,{id,status:"draft"}):json(409,{error:"Case not created"});
  }
  if(p.operation==="execute.create"){
   if(!valid(p.caseId)||!valid(p.description)||!valid(p.ownerId)||p.description.length>256||
     (p.dueAt!==undefined&&p.dueAt!==null&&(typeof p.dueAt!=="string"||Number.isNaN(Date.parse(p.dueAt)))))
     return json(400,{error:"Invalid action"});
   const id=await deps.createExecuteAction(principal,{id:p.id,caseId:p.caseId,description:p.description,ownerId:p.ownerId,dueAt:p.dueAt as string|null|undefined});
   return id?json(201,{id,status:"draft"}):json(409,{error:"Action not created"});
  }
  return json(400,{error:"Unknown operation"});
 }catch{return json(403,{error:"Operation denied"});}
}
