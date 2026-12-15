import { createHash, randomUUID } from "node:crypto";
import type { PgTransactionClient, PgTransactionRunner } from "../assess-review-postgres";
import { CALCULATION_VERSION, MODEL_VERSION } from "./catalog";
import { evaluateProcess, type Observation } from "./process-assessment";
import { maturityGap } from "./maturity-radar";
import { compareAssessors } from "./calibration";
import { compareRadars } from "./radar-comparison";
import type { DraftInput, TargetSet, ReviewInput } from "./radar-contract";

type Principal = { tenantId: string; reviewerId: string };
type Stored = {
  id: string; case_id: string; scope: string; period_start: string; period_end: string;
  approved_na: string[] | null; bindings: [string, string][] | null;
  created_by:string; model_version: string; calculation_version: string; created_at: Date; observations: Observation[];
};

export class RadarGateError extends Error {
  constructor(readonly status: number, readonly code: string) { super(code); }
}

// Use the same snapshot of reviews and authorized evidence for each read.
// A history page is one bounded query, never a set of per-assessment lookups.
function assessmentQuery(mode:"history"|"radar"|"calibration") {
  const history=mode==="history";
  const needsEvidence = history ? "r.assessment_id IS NOT NULL" : "true";
  return `SELECT a.id, a.case_id, a.scope, to_char(a.period_start,'YYYY-MM-DD') AS period_start,
    to_char(a.period_end,'YYYY-MM-DD') AS period_end, a.model_version, a.calculation_version,
    a.created_by, a.created_at, r.approved_na,
    CASE WHEN ${needsEvidence} THEN a.observations ELSE '[]'::jsonb END AS observations,
    CASE WHEN ${needsEvidence} THEN (
      SELECT jsonb_agg(jsonb_build_array(l.criterion_id,l.evidence_ref))
      FROM public.prisma_radar_criterion_evidence l
      JOIN public.evolve_evidence e
        ON e.tenant_id=l.tenant_id AND e.objective_id=l.objective_id AND e.case_id=l.case_id
        AND e.id=l.evidence_id AND e.source_ref=l.evidence_ref
      JOIN public.f1_assess_objective_evidence f
        ON f.tenant_id=e.tenant_id AND f.objective_id=e.objective_id AND f.evidence_ref=e.source_ref AND f.active
      WHERE l.tenant_id=a.tenant_id AND l.objective_id=a.objective_id AND l.case_id=a.case_id AND l.assessment_id=a.id
    ) END AS bindings
    FROM public.prisma_radar_assessments a
    LEFT JOIN public.prisma_radar_reviews r ON $4::boolean AND r.tenant_id=a.tenant_id
      AND r.objective_id=a.objective_id AND r.assessment_id=a.id
    WHERE a.tenant_id=$1 AND a.objective_id=$2 AND ${history
      ? "a.case_id=$3 ORDER BY a.created_at DESC,a.id DESC LIMIT 50"
      : mode==="calibration" ? "a.id=ANY($3::uuid[])" : "a.id=$3"}`;
}
const supportedVersion = (row:Stored) =>
  row.model_version === MODEL_VERSION && row.calculation_version === CALCULATION_VERSION;
const references = (rows: readonly Observation[]) => [...new Set(rows.flatMap(row => row.status === "scored" ? row.evidenceIds : []))];

async function lookupCaseRefs(client:PgTransactionClient,tenant:string,objective:string,caseId:string,refs:readonly string[]){
  if(!refs.length)return new Map<string,string>();
  const {rows}=await client.query<{ref:string;id:string}>(`SELECT e.source_ref AS ref,min(e.id) AS id
    FROM public.evolve_evidence e JOIN public.f1_assess_objective_evidence f
      ON f.tenant_id=e.tenant_id AND f.objective_id=e.objective_id AND f.evidence_ref=e.source_ref AND f.active
    WHERE e.tenant_id=$1 AND e.objective_id=$2 AND e.case_id=$3 AND e.source_ref=ANY($4::text[])
    GROUP BY e.source_ref HAVING count(*)=1`,[tenant,objective,caseId,refs]);
  return new Map(rows.map(r=>[r.ref,r.id]));
}

function supportedObservations(row: Stored) {
  const bindings = new Map<string,Set<string>>();
  for (const [criterion, ref] of row.bindings ?? []) {
    if (!bindings.has(criterion)) bindings.set(criterion, new Set());
    bindings.get(criterion)!.add(ref);
  }
  return row.observations.map((o):Observation => o.status === "scored" &&
    (!o.evidenceIds.length || !o.evidenceIds.every(ref => bindings.get(o.id)?.has(ref)))
    ? {id:o.id,status:"ne",score:null} : o);
}

function currentResult(row: Stored) {
  const observations = supportedObservations(row);
  const reviewed = row.approved_na !== null;
  const score = evaluateProcess(observations,{
    activeEvidenceIds: new Set(references(observations)),
    approvedNA: new Set(row.approved_na ?? []),
    validated: reviewed,
  });
  const status = !reviewed ? "draft" : score.complete ? "validated" : "evidence_review_required";
  return { observations, score, status } as const;
}

export function createPrismaStore(runner: PgTransactionRunner, principal: Principal, objectiveId: string, calibrationEnabled=false) {
  const {tenantId, reviewerId} = principal;
  const scoped = <T>(action: (client: PgTransactionClient) => Promise<T>) =>
    runner.transaction(tenantId, reviewerId, async client => {
      const {rows} = await client.query(`SELECT 1 FROM public.f1_assess_objective_reviewers
       WHERE tenant_id=$1 AND objective_id=$2 AND reviewer_id=$3 AND active`, [tenantId, objectiveId, reviewerId]);
      if (rows.length !== 1) throw new RadarGateError(403, "objective_forbidden");
      await client.query("SELECT set_config('app.objective_id',$1,true)", [objectiveId]);
      return action(client);
    });
  const assessmentRow = async (client:PgTransactionClient,id:string) => {
    const {rows} = await client.query<Stored>(assessmentQuery("radar"), [tenantId, objectiveId, id, calibrationEnabled]);
    if (!rows.length) throw new RadarGateError(404, "assessment_not_found");
    const row = rows[0];
    if (!supportedVersion(row))
      throw new RadarGateError(409, "version_not_supported");
    return row;
  };
  const readRadar = async (client:PgTransactionClient,id:string) => {
    const row = await assessmentRow(client,id);
    const {observations,score,status} = currentResult(row);
    const evidenceByCriterion=Object.fromEntries(observations.flatMap(o=>o.status==="scored"?[[o.id,o.evidenceIds]]:[]));
    const rationaleByCriterion = Object.fromEntries(observations.flatMap(observation =>
      (observation.status === "na" || observation.status === "scored") && observation.rationale ? [[observation.id,observation.rationale]] : []));
    const targets = await client.query<{targets:TargetSet;id:string}>(`SELECT targets,id::text AS id FROM public.prisma_radar_target_versions
      WHERE tenant_id=$1 AND objective_id=$2 AND assessment_id=$3 ORDER BY id DESC LIMIT 1`,[tenantId,objectiveId,id]);
    const configured = targets.rows[0]?.targets ?? {};
    return { assessmentId: row.id, processId:row.case_id, scope:row.scope, periodStart:row.period_start,
      periodEnd:row.period_end, status, scale:{min:0,max:6}, evidenceByCriterion, rationaleByCriterion, ...score,
      targetVersion:targets.rows[0]?.id??null,
      dimensions:score.dimensions.map(d=>({ ...d, target:configured[d.id]??null, gap:maturityGap(d.score,configured[d.id]??null) })),
    };
  };
  return {
    createDraft: (key: string, input: DraftInput) => scoped(async client => {
      const lookup = await client.query(`SELECT 1 FROM public.evolve_cases
       WHERE tenant_id=$1 AND objective_id=$2 AND id=$3 AND phase='assess'`, [tenantId, objectiveId, input.processId]);
      if (lookup.rows.length !== 1) throw new RadarGateError(404, "process_not_found");
      const refs = references(input.observations);
      const ids=await lookupCaseRefs(client,tenantId,objectiveId,input.processId,refs);
      if(ids.size!==refs.length)throw new RadarGateError(403,"case_evidence_forbidden");
      const hash = createHash("sha256").update(JSON.stringify([MODEL_VERSION,CALCULATION_VERSION,input])).digest("hex");
      const id = randomUUID();
      const created = await client.query<{ id: string }>(`INSERT INTO public.prisma_radar_assessments
       (id, tenant_id, objective_id, case_id, scope, period_start, period_end, model_version, calculation_version, created_by, idempotency_key, content_hash, observations)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb)
       ON CONFLICT(tenant_id,objective_id,created_by,idempotency_key) DO NOTHING RETURNING id`,
      [id,tenantId,objectiveId,input.processId,input.scope,input.periodStart,input.periodEnd,MODEL_VERSION,CALCULATION_VERSION,reviewerId,key,hash,JSON.stringify(input.observations)]);
      if (!created.rows.length) {
        const {rows} = await client.query<{ id: string; content_hash: string }>(`SELECT id,content_hash FROM public.prisma_radar_assessments
          WHERE tenant_id=$1 AND objective_id=$2 AND created_by=$3 AND idempotency_key=$4`, [tenantId,objectiveId,reviewerId,key]);
        if (rows[0]?.content_hash !== hash) throw new RadarGateError(409, "idempotency_conflict");
        return { id: rows[0].id, replayed: true };
      }
      const bound = input.observations.flatMap(o=>o.status==="scored"?o.evidenceIds.map(ref=>({criterion_id:o.id,evidence_ref:ref,evidence_id:ids.get(ref)})):[]);
      if(bound.length)await client.query(`INSERT INTO public.prisma_radar_criterion_evidence
        (tenant_id,objective_id,case_id,assessment_id,criterion_id,evidence_ref,evidence_id)
        SELECT $1,$2,$3,$4,b.criterion_id,b.evidence_ref,b.evidence_id
        FROM jsonb_to_recordset($5::jsonb) AS b(criterion_id text,evidence_ref text,evidence_id text)`,
        [tenantId,objectiveId,input.processId,id,JSON.stringify(bound)]);
      await client.query(`INSERT INTO public.evolve_audit (tenant_id,objective_id,entity_id,actor_id,event_type,payload)
        VALUES($1,$2,$3,$4,'prisma.draft.recorded',$5::jsonb)`,
      [tenantId,objectiveId,id,reviewerId,JSON.stringify({caseId:input.processId,modelVersion:MODEL_VERSION,calculationVersion:CALCULATION_VERSION})]);
      const preliminary=evaluateProcess(input.observations,{activeEvidenceIds:new Set(refs),approvedNA:new Set(),validated:false});
      await client.query(`INSERT INTO public.evolve_audit (tenant_id,objective_id,entity_id,actor_id,event_type,payload)
        VALUES($1,$2,$3,$4,'prisma.calculation.preview_recorded',$5::jsonb)`,[tenantId,objectiveId,id,reviewerId,
         JSON.stringify({modelVersion:MODEL_VERSION,calculationVersion:CALCULATION_VERSION,coverage:preliminary.coverage,
          dimensions:preliminary.dimensions.map(({id,score,coverage})=>({id,score,coverage})),status:"draft"})]);
      return { id, replayed: false };
    }),
    radar: (id:string) => scoped(client=>readRadar(client,id)),
    withVerifiedAssessment: <T>(id:string, action:(client:PgTransactionClient, radar:Awaited<ReturnType<typeof readRadar>>)=>Promise<T>) =>
      scoped(async client=>{
        if(!calibrationEnabled)throw new RadarGateError(409,"calibration_required");
        const result=await readRadar(client,id);
        if(result.status!=="validated")throw new RadarGateError(409,"validated_assessment_required");
        return action(client,result);
      }),
    calibration: (first:string,second:string) => scoped(async client=>{
      if (first===second) throw new RadarGateError(422,"distinct_assessments_required");
      const {rows}=await client.query<Stored>(assessmentQuery("calibration"),[tenantId,objectiveId,[first,second],false]);
      const a=rows.find(row=>row.id===first), b=rows.find(row=>row.id===second);
      if(!a||!b)throw new RadarGateError(404,"assessment_not_found");
      if(!supportedVersion(a)||!supportedVersion(b)||a.case_id!==b.case_id||a.scope!==b.scope||
         a.period_start!==b.period_start||a.period_end!==b.period_end)
        throw new RadarGateError(409,"calibration_context_mismatch");
      if(a.created_by===b.created_by)throw new RadarGateError(409,"distinct_assessors_required");
      const left=supportedObservations(a), right=supportedObservations(b);
      // Do not count missing/withdrawn support as an evaluator's deliberate NE choice.
      const missingSupport=(row:Stored,active:Observation[])=>row.observations.some((o,j)=>
        o.status==="scored" && (active[j].status!=="scored" || !o.rationale?.trim()));
      if(missingSupport(a,left)||missingSupport(b,right))
        throw new RadarGateError(409,"calibration_evidence_required");
      return {first,second,processId:a.case_id,scope:a.scope,periodStart:a.period_start,periodEnd:a.period_end,
        modelVersion:a.model_version,calculationVersion:a.calculation_version,...compareAssessors(left,right)};
    }),
    compare: (ids: readonly string[]) => scoped(async client=>{
      const rows = [];
      for(const id of ids) rows.push(await readRadar(client,id));
      return compareRadars(rows);
    }),
    validate: (id:string,key:string,input:ReviewInput) => scoped(async client=>{
      if(!calibrationEnabled)throw new RadarGateError(409,"calibration_required");
      const row=await assessmentRow(client,id);
      if(row.created_by===reviewerId)throw new RadarGateError(403,"independent_review_required");
      const statedNA=new Set(row.observations.filter(o=>o.status==="na").map(o=>o.id));
      if(input.approvedNA.some(id=>!statedNA.has(id)))throw new RadarGateError(422,"na_not_submitted");
      const current = supportedObservations(row);
      // Calculate again on server using current evidence. No client score/coverage/approval state is accepted.
      const candidate=evaluateProcess(current,{activeEvidenceIds:new Set(references(current)),approvedNA:new Set(input.approvedNA),validated:true});
      if(!candidate.complete || row.observations.some(o=>o.status==="scored"&&!o.rationale?.trim()))
        throw new RadarGateError(422,"evidence_or_rationale_insufficient");
      const write=await client.query(`INSERT INTO public.prisma_radar_reviews
       (tenant_id,objective_id,assessment_id,reviewer_id,approved_na,rationale,idempotency_key) VALUES($1,$2,$3,$4,$5::text[],$6,$7)
       ON CONFLICT(assessment_id) DO NOTHING RETURNING assessment_id`,[tenantId,objectiveId,id,reviewerId,input.approvedNA,input.rationale,key]);
      if(!write.rows.length){
        const existing=await client.query<{same:boolean}>(`SELECT reviewer_id=$4 AND approved_na=$5::text[] AND rationale=$6 AND idempotency_key=$7::uuid AS same
         FROM public.prisma_radar_reviews WHERE tenant_id=$1 AND objective_id=$2 AND assessment_id=$3`,
          [tenantId,objectiveId,id,reviewerId,input.approvedNA,input.rationale,key]);
        if(!existing.rows[0]?.same)throw new RadarGateError(409,"assessment_already_reviewed");
        return {replayed:true};
      }
      await client.query(`INSERT INTO public.evolve_audit (tenant_id,objective_id,entity_id,actor_id,event_type,payload)
        VALUES($1,$2,$3,$4,'prisma.assessment.reviewed',$5::jsonb)`,[tenantId,objectiveId,id,reviewerId,
        JSON.stringify({calculationVersion:CALCULATION_VERSION,approvedNA:input.approvedNA})]);
      return {replayed:false};
    }),
    setTargets: (id:string,key:string,targets:TargetSet) => scoped(async client=>{
      await readRadar(client,id);
      const result = await client.query<{id:string}>(`INSERT INTO public.prisma_radar_target_versions
        (tenant_id,objective_id,assessment_id,created_by,idempotency_key,targets) VALUES($1,$2,$3,$4,$5,$6::jsonb)
        ON CONFLICT(tenant_id,objective_id,assessment_id,created_by,idempotency_key) DO NOTHING RETURNING id::text`,
        [tenantId,objectiveId,id,reviewerId,key,JSON.stringify(targets)]);
      if(!result.rows.length){
        const existing = await client.query<{id:string;same:boolean}>(`SELECT id::text,targets=$6::jsonb AS same FROM public.prisma_radar_target_versions
         WHERE tenant_id=$1 AND objective_id=$2 AND assessment_id=$3 AND created_by=$4 AND idempotency_key=$5`,
         [tenantId,objectiveId,id,reviewerId,key,JSON.stringify(targets)]);
        if(!existing.rows[0]?.same) throw new RadarGateError(409,"idempotency_conflict");
        return { version:existing.rows[0].id,replayed:true };
      }
      const version=result.rows[0].id;
      await client.query(`INSERT INTO public.evolve_audit (tenant_id,objective_id,entity_id,actor_id,event_type,payload)
        VALUES($1,$2,$3,$4,'prisma.targets.recorded',$5::jsonb)`,[tenantId,objectiveId,id,reviewerId,JSON.stringify({version})]);
      return {version,replayed:false};
    }),
    history: (caseId: string) => scoped(async client => {
      const {rows} = await client.query<Stored>(assessmentQuery("history"), [tenantId, objectiveId, caseId, calibrationEnabled]);
      return { items: rows.map(r => ({
        assessmentId:r.id, processId:r.case_id, scope:r.scope, periodStart:r.period_start,
        periodEnd:r.period_end, modelVersion:r.model_version, calculationVersion:r.calculation_version,
        createdAt:r.created_at,
        status: !supportedVersion(r) ? "version_not_supported" as const
          : r.approved_na === null ? "draft" as const : currentResult(r).status,
      })) };
    }),
  };
}
