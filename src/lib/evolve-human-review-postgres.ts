/** F3/F6 human decisions. Runtime role must be NOBYPASSRLS; no admin connection. */
import type { PgScopedPool } from "./assess-review-pg-runner";
import type { F1EvolvePrincipal } from "./evolve-f3-f4-postgres";
export type HumanDecision="approve"|"reject"|"request_evidence";
export type ReviewPhase="assess"|"optimize";
export interface HumanReviewInput {phase:ReviewPhase;entityId:string;decision:HumanDecision;expectedVersion:number;rationale:string;evidenceRefs:readonly string[];}
const valid=(v:unknown):v is string=>typeof v==="string"&&v.trim().length>0&&v.length<=256;
export function createEvolveHumanReviewPostgres(pool:PgScopedPool){
 return async function decide(p:F1EvolvePrincipal,input:HumanReviewInput):Promise<{version:number;status:string}>{
  if(!p||![p.tenantId,p.objectiveId,p.actorId,p.auth0Subject].every(valid)||!input||
    !["assess","optimize"].includes(input.phase)||!valid(input.entityId)||
    !["approve","reject","request_evidence"].includes(input.decision)||
    !Number.isSafeInteger(input.expectedVersion)||input.expectedVersion<1||
    !valid(input.rationale)||!Array.isArray(input.evidenceRefs)||
    input.evidenceRefs.length>50||!input.evidenceRefs.every(valid)||
    new Set(input.evidenceRefs).size!==input.evidenceRefs.length)throw Error("Invalid review");
  const client=await pool.connect();let began=false;
  try{
   await client.query("BEGIN");began=true;
   await client.query("SELECT set_config('app.tenant_id',$1,true)",[p.tenantId]);
   await client.query("SELECT set_config('app.objective_id',$1,true)",[p.objectiveId]);
   await client.query("SELECT set_config('app.actor_id',$1,true)",[p.actorId]);
   // F1 membership RLS is intentionally restricted to the identity-lookup context.
   // Verify the Auth0 subject there, then restore the tenant-scoped reviewer context
   // before checking objective permissions and mutating the reviewed entity.
   await client.query("SELECT set_config('app.tenant_id',$1,true)",["identity-lookup"]);
   await client.query("SELECT set_config('app.actor_id',$1,true)",[p.auth0Subject]);
   const membership=await client.query<{allowed:boolean}>(`SELECT EXISTS(SELECT 1 FROM f1_assess_memberships
     WHERE auth0_subject=$1 AND tenant_id=$2 AND reviewer_id=$3
       AND active=true AND can_review=true) AS allowed`,[p.auth0Subject,p.tenantId,p.actorId]);
   if(membership.rows[0]?.allowed!==true)throw Error("F1 membership denied");
   await client.query("SELECT set_config('app.tenant_id',$1,true)",[p.tenantId]);
   await client.query("SELECT set_config('app.actor_id',$1,true)",[p.actorId]);
   const access=await client.query<{allowed:boolean}>(`SELECT EXISTS(
     SELECT 1 FROM f1_assess_objective_reviewers
     WHERE tenant_id=$1 AND objective_id=$2 AND reviewer_id=$3 AND active=true
   ) AS allowed`,[p.tenantId,p.objectiveId,p.actorId]);
   if(access.rows[0]?.allowed!==true)throw Error("F1 objective review authorization denied");
   if(input.evidenceRefs.length){
    const evidence=await client.query<{matches:number}>(`SELECT count(DISTINCT evidence_ref)::int AS matches
      FROM f1_assess_objective_evidence WHERE tenant_id=$1 AND objective_id=$2
      AND evidence_ref=ANY($3::text[]) AND active=true`,[p.tenantId,p.objectiveId,input.evidenceRefs]);
    if(evidence.rows[0]?.matches!==input.evidenceRefs.length)throw Error("Evidence authorization denied");
   }
   let result:{version:number;status:string}|undefined;
   if(input.phase==="assess"){
    const status=input.decision==="approve"?"approved":input.decision==="reject"?"cancelled":"draft";
    const changed=await client.query<{version:number;status:string}>(`UPDATE evolve_cases
      SET status=$1,version=version+1,updated_at=now()
      WHERE id=$2 AND tenant_id=$3 AND objective_id=$4 AND version=$5
        AND phase='assess' AND status IN ('draft','awaiting_approval')
      RETURNING version,status`,[status,input.entityId,p.tenantId,p.objectiveId,input.expectedVersion]);
    result=changed.rows[0];
   }else{
    const status=input.decision==="approve"?"approved":input.decision==="reject"?"rejected":"needs_evidence";
    const changed=await client.query<{version:number;status:string}>(`UPDATE evolve_optimizations
      SET decision=$1,version=version+1 WHERE id=$2 AND tenant_id=$3
      AND objective_id=$4 AND version=$5 AND decision IN ('proposed','needs_evidence')
      AND ($1 <> 'approved' OR EXISTS (
        SELECT 1 FROM public.evolve_active_measurements m
        WHERE m.tenant_id=$3 AND m.objective_id=$4 AND m.case_id=evolve_optimizations.case_id
        AND m.observation_id=evolve_optimizations.observation_id AND m.source_ref=ANY($6::text[])
      ))
      RETURNING version,decision AS status`,[status,input.entityId,p.tenantId,p.objectiveId,input.expectedVersion,input.evidenceRefs]);
    result=changed.rows[0];
   }
   if(!result)throw Error("Review conflict or inaccessible record");
   await client.query(`INSERT INTO evolve_audit(tenant_id,objective_id,entity_id,actor_id,event_type,payload)
     VALUES($1,$2,$3,$4,$5,$6::jsonb)`,[p.tenantId,p.objectiveId,input.entityId,p.actorId,
      input.phase+"."+input.decision,JSON.stringify({rationale:input.rationale,evidenceRefs:input.evidenceRefs,version:result.version})]);
   await client.query("COMMIT");return result;
  }catch(e){if(began){try{await client.query("ROLLBACK");}catch{}}throw e;}
  finally{client.release();}
 };
}
