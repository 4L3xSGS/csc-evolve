import "server-only";
import {Pool} from "pg";
import {auth0} from "@/lib/auth0";
import {createScopedPgTransactionRunner} from "@/lib/assess-review-pg-runner";
import {createF1AssessAuthorizationAdapters} from "@/lib/assess-review-f1-postgres";
import {createEvolveHumanReviewPostgres} from "@/lib/evolve-human-review-postgres";
import {handleEvolveHumanReviewPost} from "@/lib/evolve-human-review-http";
import type {F1EvolvePrincipal} from "@/lib/evolve-f3-f4-postgres";
import type {PgScopedPool} from "@/lib/assess-review-pg-runner";
const json=(status:number,error:string)=>new Response(JSON.stringify({error}),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
/** Explicitly disabled by default; production must not be enabled without separate approval. */
export async function POST(request:Request):Promise<Response>{
 if(process.env.EVOLVE_HUMAN_REVIEW_HTTP_ENABLED!=="true")return json(503,"Human review disabled");
 const url=process.env.ASSESS_REVIEW_DATABASE_URL;
 const origin=process.env.ASSESS_REVIEW_ALLOWED_ORIGIN;
 if(!url||!origin||!origin.startsWith("https://"))return json(503,"Service unavailable");
 const objectiveId=new URL(request.url).searchParams.get("objectiveId");
 if(!objectiveId||objectiveId.trim().length>256)return json(400,"Objective required");
 const pool=new Pool({connectionString:url,max:5,connectionTimeoutMillis:3000});
 try{
  const runner=createScopedPgTransactionRunner(pool as unknown as PgScopedPool);
  const f1=createF1AssessAuthorizationAdapters(runner);
  return await handleEvolveHumanReviewPost(request,{
   allowedOrigins:[origin],
   authenticate:async():Promise<F1EvolvePrincipal|null>=>{
    const subject=(await auth0.getSession())?.user?.sub;
    if(typeof subject!=="string"||!subject.trim()||subject.length>256)return null;
    const membership=await f1.membership.resolveReviewMembership(subject);
    if(!membership||!membership.permissions.includes("assess:review"))return null;
    if(!await f1.objectives.objectiveBelongsToTenantAndReviewer(membership.tenantId,objectiveId,membership.reviewerId))return null;
    return {auth0Subject:subject,tenantId:membership.tenantId,objectiveId,actorId:membership.reviewerId};
   },
   decide:createEvolveHumanReviewPostgres(pool as unknown as PgScopedPool)
  });
 }catch{return json(503,"Service unavailable");}
 finally{await pool.end();}
}
