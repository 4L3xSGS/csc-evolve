import "server-only";
import {Pool} from "pg";
import {auth0} from "@/lib/auth0";
import {createScopedPgTransactionRunner} from "@/lib/assess-review-pg-runner";
import {createF1AssessAuthorizationAdapters} from "@/lib/assess-review-f1-postgres";
import {createEvolveF5F6Postgres} from "@/lib/evolve-f5-f6-postgres";
import {handleMonitorOptimizePost} from "@/lib/evolve-f5-f6-http";
import type {F1EvolvePrincipal} from "@/lib/evolve-f3-f4-postgres";
import type {PgScopedPool} from "@/lib/assess-review-pg-runner";
const json=(status:number,error:string)=>new Response(JSON.stringify({error}),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
/** Disabled by default until F1 authorization and end-to-end review are homologated. */
export async function POST(request:Request):Promise<Response>{
 if(process.env.EVOLVE_MONITOR_OPTIMIZE_HTTP_ENABLED!=="true")return json(503,"Monitor/Optimize endpoint disabled");
 const url=process.env.ASSESS_REVIEW_DATABASE_URL;
 const origin=process.env.ASSESS_REVIEW_ALLOWED_ORIGIN;
 if(!url||!origin||!origin.startsWith("https://"))return json(503,"Service unavailable");
 const objectiveId=new URL(request.url).searchParams.get("objectiveId");
 if(!objectiveId||!objectiveId.trim()||objectiveId.length>256)return json(400,"Objective required");
 const pool=new Pool({connectionString:url,max:5,connectionTimeoutMillis:3000});
 try{
  const runner=createScopedPgTransactionRunner(pool as unknown as PgScopedPool);
  const f1=createF1AssessAuthorizationAdapters(runner);
  const persistence=createEvolveF5F6Postgres(pool as unknown as PgScopedPool);
  return await handleMonitorOptimizePost(request,{
   allowedOrigins:[origin],
   authenticate:async():Promise<F1EvolvePrincipal|null>=>{
    const subject=(await auth0.getSession())?.user?.sub;
    if(typeof subject!=="string"||!subject.trim()||subject.length>256)return null;
    const membership=await f1.membership.resolveReviewMembership(subject);
    if(!membership||!membership.permissions.includes("assess:review"))return null;
    const allowed=await f1.objectives.objectiveBelongsToTenantAndReviewer(membership.tenantId,objectiveId,membership.reviewerId);
    if(!allowed)return null;
    return {auth0Subject:subject,tenantId:membership.tenantId,objectiveId,actorId:membership.reviewerId};
   },
   createMetric:persistence.createMetric,
   recordObservation:persistence.recordObservation,
   proposeOptimization:persistence.proposeOptimization,
   traceOptimization:persistence.traceOptimization,
  });
 }catch{return json(503,"Service unavailable");}
 finally{await pool.end();}
}
