/** F5/F6 persistence. Requires F1 server-resolved principal and non-owner NOBYPASSRLS PostgreSQL pool. */
import type { PgScopedPool } from "./assess-review-pg-runner";
import type { F1EvolvePrincipal } from "./evolve-f3-f4-postgres";
const valid=(x:unknown):x is string=>typeof x==="string"&&x.trim().length>0&&x.length<=256;
export interface MetricDraft { id:string; caseId:string; name:string; unit:string; baseline:number|null; target:number; direction:"increase"|"decrease"; }
export interface ObservationDraft { id:string; metricId:string; value:number; sourceRef:string; measuredAt:string; }
export interface OptimizationDraft { id:string; caseId:string; observationId:string; rationale:string; }
export interface OptimizationTrace {
  id:string; caseId:string; rationale:string; decision:"proposed"|"needs_evidence"|"approved"|"rejected";
  version:number; observationId:string; metricId:string; name:string; unit:string;
  baseline:string|null; target:string; direction:"increase"|"decrease"; value:string; delta:string;
  targetMet:boolean; measuredAt:string; sourceRef:string; nextCases:string[];
}
export function createEvolveF5F6Postgres(pool:PgScopedPool) {
 async function scoped<T>(p:F1EvolvePrincipal, fn:(client:Awaited<ReturnType<PgScopedPool["connect"]>>)=>Promise<T>):Promise<T>{
  if(!p||![p.tenantId,p.objectiveId,p.actorId,p.auth0Subject].every(valid))throw Error("Verified F1 principal required");
  const c=await pool.connect();let began=false;
  try{
   await c.query("BEGIN");began=true;
   await c.query("SELECT set_config('app.tenant_id',$1,true)",[p.tenantId]);
   await c.query("SELECT set_config('app.actor_id',$1,true)",[p.actorId]);
   await c.query("SELECT set_config('app.objective_id',$1,true)",[p.objectiveId]);
   const a=await c.query<{allowed:boolean}>(`SELECT EXISTS (SELECT 1 FROM f1_assess_objective_reviewers
    WHERE tenant_id=$1 AND objective_id=$2 AND reviewer_id=$3 AND active=true) AS allowed`,
    [p.tenantId,p.objectiveId,p.actorId]);
   if(a.rows[0]?.allowed!==true)throw Error("F1 objective access denied");
   const value=await fn(c);await c.query("COMMIT");return value;
  }catch(e){if(began){try{await c.query("ROLLBACK");}catch{/* preserve original */}}throw e;}
  finally{c.release();}
 }
 async function audit(c:Awaited<ReturnType<PgScopedPool["connect"]>>,p:F1EvolvePrincipal,id:string,event:string){
  await c.query("INSERT INTO evolve_audit(tenant_id,objective_id,entity_id,actor_id,event_type) VALUES($1,$2,$3,$4,$5)",
   [p.tenantId,p.objectiveId,id,p.actorId,event]);
 }
 return {
  async createMetric(p:F1EvolvePrincipal,d:MetricDraft){
   if(!d||![d.id,d.caseId,d.name,d.unit].every(valid)||!Number.isFinite(d.target)||
     (d.baseline!==null&&!Number.isFinite(d.baseline))||!["increase","decrease"].includes(d.direction))
     throw Error("Invalid metric");
   return scoped(p,async c=>{
    const r=await c.query<{id:string}>(`INSERT INTO evolve_metrics
     (id,tenant_id,objective_id,case_id,name,unit,baseline,target,direction,created_by)
     SELECT $1,$2,$3,id,$5,$6,$7,$8,$9,$10 FROM evolve_cases
     WHERE id=$4 AND tenant_id=$2 AND objective_id=$3 AND status='approved' RETURNING id`,
     [d.id,p.tenantId,p.objectiveId,d.caseId,d.name,d.unit,d.baseline,d.target,d.direction,p.actorId]);
    if(r.rows.length!==1)throw Error("Approved ASSESS case required");
    await audit(c,p,d.id,"monitor.metric.created");return r.rows[0].id;
   });
  },
  async recordObservation(p:F1EvolvePrincipal,d:ObservationDraft){
   if(!d||![d.id,d.metricId,d.sourceRef].every(valid)||!Number.isFinite(d.value)||
     !valid(d.measuredAt)||Number.isNaN(Date.parse(d.measuredAt)))throw Error("Invalid observation");
   return scoped(p,async c=>{
    // F1 evidence registry is the authoritative source for referenced measurements.
    const e=await c.query<{allowed:boolean}>(`SELECT EXISTS(SELECT 1 FROM f1_assess_objective_evidence
      WHERE tenant_id=$1 AND objective_id=$2 AND evidence_ref=$3 AND active=true) AS allowed`,
      [p.tenantId,p.objectiveId,d.sourceRef]);
    if(e.rows[0]?.allowed!==true)throw Error("Evidence not authorized");
    const r=await c.query<{id:string}>(`INSERT INTO evolve_observations
      (id,tenant_id,objective_id,metric_id,value,source_ref,measured_at,created_by)
      SELECT $1,$2,$3,id,$5,$6,$7,$8 FROM evolve_metrics
      WHERE id=$4 AND tenant_id=$2 AND objective_id=$3 RETURNING id`,
      [d.id,p.tenantId,p.objectiveId,d.metricId,d.value,d.sourceRef,d.measuredAt,p.actorId]);
    if(r.rows.length!==1)throw Error("Metric not authorized");
    await audit(c,p,d.id,"monitor.observation.recorded");return r.rows[0].id;
   });
  },
  async proposeOptimization(p:F1EvolvePrincipal,d:OptimizationDraft){
   if(!d||![d.id,d.caseId,d.observationId,d.rationale].every(valid))throw Error("Invalid optimization");
   return scoped(p,async c=>{
    const result=await c.query(`WITH measurement AS (
      SELECT * FROM public.evolve_active_measurements
      WHERE tenant_id=$2 AND objective_id=$3 AND case_id=$4 AND observation_id=$5
    ), proposed AS (
      INSERT INTO public.evolve_optimizations
       (id,tenant_id,objective_id,case_id,observation_id,rationale,decision,created_by)
      SELECT $1,tenant_id,objective_id,case_id,observation_id,$6,'proposed',$7 FROM measurement
      RETURNING id,tenant_id,objective_id,created_by
    )
    INSERT INTO public.evolve_audit(tenant_id,objective_id,entity_id,actor_id,event_type,payload)
     SELECT o.tenant_id,o.objective_id,o.id,o.created_by,'optimize.proposal.created',
       jsonb_build_object('caseId',m.case_id,'metricId',m.metric_id,'observationId',m.observation_id,
         'value',m.value,'target',m.target,'delta',m.delta,'targetMet',m.target_met,'direction',m.direction)
     FROM proposed o CROSS JOIN measurement m RETURNING 1`,
     [d.id,p.tenantId,p.objectiveId,d.caseId,d.observationId,d.rationale,p.actorId]);
    if(result.rows.length!==1)throw Error("Approved case and active measurement required");
    return d.id;
   });
  },
  async traceOptimization(p:F1EvolvePrincipal,id:string){
   if(!valid(id))throw Error("Invalid proposal");
   return scoped(p,async c=>{
    const result=await c.query<OptimizationTrace>(`SELECT o.id,o.case_id AS "caseId",o.rationale,o.decision,o.version,
      m.observation_id AS "observationId",m.metric_id AS "metricId",m.name,m.unit,
      m.baseline::text,m.target::text,m.direction,m.value::text,m.delta::text,m.target_met AS "targetMet",
      to_char(m.measured_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "measuredAt",
      m.source_ref AS "sourceRef", ARRAY(
       SELECT c.id FROM public.evolve_cases c WHERE c.tenant_id=o.tenant_id AND c.objective_id=o.objective_id
       AND c.source_optimization_id=o.id ORDER BY c.id LIMIT 50
      ) AS "nextCases"
     FROM public.evolve_optimizations o JOIN public.evolve_active_measurements m
       ON m.tenant_id=o.tenant_id AND m.objective_id=o.objective_id AND m.case_id=o.case_id AND m.observation_id=o.observation_id
     WHERE o.tenant_id=$1 AND o.objective_id=$2 AND o.id=$3`,[p.tenantId,p.objectiveId,id]);
    if(result.rows.length!==1)throw Error("Proposal or evidence unavailable");
    return result.rows[0];
   });
  },
 };
}
