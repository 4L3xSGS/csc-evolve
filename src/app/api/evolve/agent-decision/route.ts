/** Authenticated and audited decision proposal, never an execution endpoint. */
import "server-only";
import {Pool} from "pg";
import {auth0} from "@/lib/auth0";
import {createScopedPgTransactionRunner,type PgScopedPool} from "@/lib/assess-review-pg-runner";
import {createF1AssessAuthorizationAdapters} from "@/lib/assess-review-f1-postgres";
import {prepareIntegratedDecision} from "@/lib/integrated-agent-decision";
import type {GoalKind,MethodRequest} from "@/lib/method-intelligence";
import type {JourneyPhase} from "@/lib/agent-orchestration";
const json=(status:number,payload:Record<string,unknown>)=>new Response(JSON.stringify(payload),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
const valid=(x:unknown):x is string=>typeof x==="string"&&x.trim().length>0&&x.length<=256;
export async function POST(request:Request):Promise<Response>{
 if(process.env.EVOLVE_AGENT_DECISION_HTTP_ENABLED!=="true")return json(503,{error:"Agent decision disabled"});
 const origin=process.env.ASSESS_REVIEW_ALLOWED_ORIGIN, url=process.env.ASSESS_REVIEW_DATABASE_URL;
 if(!origin?.startsWith("https://")||!url)return json(503,{error:"Service unavailable"});
 if(request.headers.get("origin")!==origin||request.headers.get("sec-fetch-site")==="cross-site")return json(403,{error:"Origin denied"});
 if(!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return json(415,{error:"JSON required"});
 const len=Number(request.headers.get("content-length")??0);
 if(!Number.isFinite(len)||len>16384)return json(413,{error:"Payload too large"});
 const objectiveId=new URL(request.url).searchParams.get("objectiveId");
 if(!valid(objectiveId))return json(400,{error:"Objective required"});
 let body:unknown;
 try{const raw=await request.text();if(raw.length>16384)return json(413,{error:"Payload too large"});body=JSON.parse(raw);}
 catch{return json(400,{error:"Invalid JSON"});}
 if(!body||typeof body!=="object"||Array.isArray(body))return json(400,{error:"Invalid payload"});
 const p=body as Record<string,unknown>;
 if(["tenantId","actorId","auth0Subject","reviewerId","approvedByHuman","authenticatedTenantId","evidence"].some(k=>Object.hasOwn(p,k)))return json(403,{error:"Identity and evidence authority fields forbidden"});
 if(!valid(p.objective)||!["assess","execute","monitor","optimize"].includes(p.phase as string)||
    !Array.isArray(p.evidenceRefs)||p.evidenceRefs.length<1||p.evidenceRefs.length>50||
    !p.evidenceRefs.every(valid)||new Set(p.evidenceRefs).size!==p.evidenceRefs.length||
    !p.method||typeof p.method!=="object"||Array.isArray(p.method))return json(400,{error:"Invalid decision request"});
 const method=p.method as Record<string,unknown>;
 if(!["causal","prioritize","risk","model","improve","simple-action"].includes(method.goal as string))
  return json(400,{error:"Invalid method goal"});
 const pool=new Pool({connectionString:url,max:5,connectionTimeoutMillis:3000});
 try{
  const subject=(await auth0.getSession())?.user?.sub;
  if(!valid(subject))return json(401,{error:"Unauthorized"});
  const runner=createScopedPgTransactionRunner(pool as unknown as PgScopedPool);
  const f1=createF1AssessAuthorizationAdapters(runner);
  const membership=await f1.membership.resolveReviewMembership(subject);
  if(!membership||!membership.permissions.includes("assess:review"))return json(403,{error:"Forbidden"});
  if(!await f1.objectives.objectiveBelongsToTenantAndReviewer(membership.tenantId,objectiveId,membership.reviewerId))
   return json(403,{error:"Objective forbidden"});
  if(!await f1.evidence.evidenceBelongsToObjective(membership.tenantId,objectiveId,p.evidenceRefs as string[]))
   return json(403,{error:"Evidence forbidden"});
  const decision=prepareIntegratedDecision({
   objectiveId,tenantId:membership.tenantId,authenticatedTenantId:membership.tenantId,
   objective:p.objective as string,phase:p.phase as JourneyPhase,evidenceRefs:p.evidenceRefs as string[],
   evidence:(p.evidenceRefs as string[]).map(ref=>({ref,verified:true})),
   approvedByHuman:false,method:method as Omit<MethodRequest,"objective">
  });
  if(decision.status==="blocked")return json(400,{error:"Decision blocked",issues:decision.issues});
  if(decision.status==="needs_evidence")return json(422,{error:"Additional information required",issues:decision.issues});
  // Audit the proposal in a tenant/actor-scoped transaction. This does not approve it.
  await runner.transaction(membership.tenantId,membership.reviewerId,async client=>{
   await client.query("SELECT set_config('app.objective_id',$1,true)",[objectiveId]);
   await client.query(`INSERT INTO evolve_audit(tenant_id,objective_id,entity_id,actor_id,event_type,payload)
    VALUES($1,$2,$3,$4,'agents.decision.proposed',$5::jsonb)`,[
     membership.tenantId,objectiveId,objectiveId,membership.reviewerId,
     JSON.stringify({phase:decision.plan?.phase,methods:decision.methods?.selectedMethods,
       agents:decision.selectedAgents,evidenceRefs:decision.evidenceRefs,
       rationale:decision.rationale,rejectedAlternatives:decision.rejectedAlternatives,
       status:decision.status,executionAuthorized:false})
   ]);
  });
  return json(200,{...decision,tenantId:undefined});
 }catch{return json(503,{error:"Decision service unavailable"});}
 finally{await pool.end();}
}
