/** Authenticated F3/F6 human decision HTTP boundary. */
import type {F1EvolvePrincipal} from "./evolve-f3-f4-postgres";
import type {HumanReviewInput} from "./evolve-human-review-postgres";
type Deps={allowedOrigins:readonly string[];authenticate():Promise<F1EvolvePrincipal|null>;decide(p:F1EvolvePrincipal,input:HumanReviewInput):Promise<{version:number;status:string}>};
const json=(status:number,payload:Record<string,unknown>)=>new Response(JSON.stringify(payload),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
const valid=(x:unknown):x is string=>typeof x==="string"&&x.trim().length>0&&x.length<=256;
export async function handleEvolveHumanReviewPost(request:Request,deps:Deps):Promise<Response>{
 if(request.method!=="POST")return json(405,{error:"Method not allowed"});
 if(!deps||!Array.isArray(deps.allowedOrigins)||!deps.allowedOrigins.length||
    typeof deps.authenticate!=="function"||typeof deps.decide!=="function")return json(503,{error:"Unavailable"});
 const origin=request.headers.get("origin");
 if(!origin||!deps.allowedOrigins.includes(origin)||request.headers.get("sec-fetch-site")==="cross-site")
  return json(403,{error:"Origin denied"});
 if(!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return json(415,{error:"JSON required"});
 const declared=Number(request.headers.get("content-length")??0);
 if(!Number.isFinite(declared)||declared>16384)return json(413,{error:"Payload too large"});
 let principal:F1EvolvePrincipal|null;
 try{principal=await deps.authenticate();}catch{return json(401,{error:"Unauthorized"});}
 if(!principal||![principal.auth0Subject,principal.tenantId,principal.objectiveId,principal.actorId].every(valid))return json(401,{error:"Unauthorized"});
 let input:unknown;
 try{const raw=await request.text();if(raw.length>16384)return json(413,{error:"Payload too large"});input=JSON.parse(raw);}
 catch{return json(400,{error:"Invalid JSON"});}
 if(!input||typeof input!=="object"||Array.isArray(input))return json(400,{error:"Invalid payload"});
 const p=input as Record<string,unknown>;
 if(["tenantId","objectiveId","actorId","auth0Subject","reviewerId","approved"].some(k=>Object.hasOwn(p,k)))
  return json(403,{error:"Identity fields forbidden"});
 if(!["assess","optimize"].includes(p.phase as string)||!valid(p.entityId)||
   !["approve","reject","request_evidence"].includes(p.decision as string)||
   !Number.isSafeInteger(p.expectedVersion)||Number(p.expectedVersion)<1||
   !valid(p.rationale)||!Array.isArray(p.evidenceRefs)||p.evidenceRefs.length>50||!p.evidenceRefs.every(valid))
  return json(400,{error:"Invalid review"});
 try{
  const result=await deps.decide(principal,p as unknown as HumanReviewInput);
  return json(200,{status:result.status,version:result.version});
 }catch{return json(409,{error:"Review denied or version conflict"});}
}
