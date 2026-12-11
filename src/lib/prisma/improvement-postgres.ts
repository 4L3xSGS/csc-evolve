import {createHash,randomUUID} from "node:crypto";
import type {PgTransactionClient} from "../assess-review-postgres";
import {NEXTDROP_OBJECTIVE_ID} from "../nextdrop-process-designer";
import type {AutomationArchitecture} from "../nextdrop-automation-architect";
import type {QualityReport} from "../nextdrop-quality-reviewer";
import {createPrismaStore,RadarGateError} from "./radar-postgres";
import type {PlanInput,PlanItem} from "./improvement-contract";

type RadarStore=ReturnType<typeof createPrismaStore>;
type Radar=Awaited<ReturnType<RadarStore["radar"]>>;
type Link=NonNullable<PlanInput["ai02"]>;
type Stored={id:string;criterion_id:string;evidence_ref:string;evidence_id:string;pain:string;action:string;benefit:string;
 additional_benefit:string;front:PlanInput["front"];proposal_id:string|null;proposal_version:number|null;step:number|null};
const cols="id,criterion_id,evidence_ref,evidence_id,pain,action,benefit,additional_benefit,front,proposal_id,proposal_version,step";
const asLink=(row:Stored):PlanInput["ai02"]=>row.proposal_id&&row.proposal_version&&row.step?
 {proposalId:row.proposal_id,proposalVersion:row.proposal_version,step:row.step}:null;

export function createImprovementStore(prisma:RadarStore,principal:{tenantId:string;reviewerId:string},objective:string){
 const {tenantId,reviewerId}=principal;
 async function evidence(client:PgTransactionClient,radar:Radar,criterion:string,ref:string){
  if(!radar.evidenceByCriterion[criterion]?.includes(ref)||!radar.rationaleByCriterion[criterion]?.trim())return null;
  const found=await client.query<{id:string}>(`SELECT e.id FROM public.evolve_evidence e JOIN public.f1_assess_objective_evidence f
   ON f.tenant_id=e.tenant_id AND f.objective_id=e.objective_id AND f.evidence_ref=e.source_ref AND f.active
   WHERE e.tenant_id=$1 AND e.objective_id=$2 AND e.case_id=$3 AND e.source_ref=$4 ORDER BY e.id LIMIT 2`,[tenantId,objective,radar.processId,ref]);
  return found.rows.length===1?found.rows[0].id:null;
 }
 async function architecture(client:PgTransactionClient,link:Link,ref:string){
  if(objective!==NEXTDROP_OBJECTIVE_ID)return null;
  const {rows}=await client.query<{quality:QualityReport;architecture:AutomationArchitecture|null}>(`SELECT q.report AS quality, a.report AS architecture
   FROM public.evolve_agent_proposals p JOIN public.evolve_agent_quality_reports q
     ON q.tenant_id=p.tenant_id AND q.objective_id=p.objective_id AND q.proposal_id=p.id AND q.proposal_version=p.version-1
   LEFT JOIN public.evolve_agent_automation_architectures a
     ON a.tenant_id=p.tenant_id AND a.objective_id=p.objective_id AND a.proposal_id=p.id AND a.proposal_version=p.version
   WHERE p.tenant_id=$1 AND p.objective_id=$2 AND p.id=$3 AND p.version=$4 AND p.phase='execute' AND p.status='approved'
    AND p.proposal->'design'->>'agent'='process-designer' AND p.proposal->'design'->>'caseLabel'='NextDrop (fictício)'
    AND $5=ANY(p.evidence_refs) AND NOT EXISTS (
     SELECT 1 FROM unnest(p.evidence_refs) e(ref) WHERE NOT EXISTS (
      SELECT 1 FROM public.f1_assess_objective_evidence f WHERE f.tenant_id=p.tenant_id AND f.objective_id=p.objective_id
       AND f.evidence_ref=e.ref AND f.active))`,[tenantId,objective,link.proposalId,link.proposalVersion,ref]);
  const row=rows[0];
  if(!row||row.quality.agent!=="quality-reviewer"||row.quality.reviewedVersion!==link.proposalVersion-1||
     row.quality.executionAuthorized!==false||!row.quality.steps.find(s=>s.step===link.step&&s.primarySource?.ref===ref))return null;
  if(!row.architecture)return {state:"awaiting_report" as const,advice:null};
  const a=row.architecture;
  const step=a.steps.find(s=>s.step===link.step&&s.evidenceRef===ref);
  if(a.agent!=="automation-architect"||a.status!=="draft_for_human_review"||a.executionAuthorized!==false||
     a.approvedVersion!==link.proposalVersion||a.qualityVersion!==link.proposalVersion-1||!step)return null;
  return {state:"ready" as const,advice:step.recommendation};
 }
 function inAssessment<T>(id:string,fn:(client:PgTransactionClient,radar:Radar)=>Promise<T>){
  return prisma.withVerifiedAssessment(id,fn);
 }
 return {
  add:(assessmentId:string,key:string,input:PlanInput)=>inAssessment(assessmentId,async(client,radar)=>{
   const evidenceId=await evidence(client,radar,input.criterionId,input.evidenceRef);
   if(!evidenceId)throw new RadarGateError(422,"criterion_evidence_mismatch");
   if(input.ai02&&!await architecture(client,input.ai02,input.evidenceRef))throw new RadarGateError(409,"ai02_scope_or_step_mismatch");
   const hash=createHash("sha256").update(JSON.stringify([input,evidenceId])).digest("hex");
   const id=randomUUID();
   const written=await client.query<{id:string}>(`INSERT INTO public.prisma_radar_improvements
    (id,tenant_id,objective_id,assessment_id,case_id,criterion_id,evidence_id,evidence_ref,pain,action,benefit,additional_benefit,front,
     proposal_id,proposal_version,step,created_by,idempotency_key,content_hash)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
    ON CONFLICT(tenant_id,objective_id,assessment_id,created_by,idempotency_key) DO NOTHING RETURNING id`,
   [id,tenantId,objective,assessmentId,radar.processId,input.criterionId,evidenceId,input.evidenceRef,input.pain,input.action,input.benefit,
    input.additionalBenefit,input.front,input.ai02?.proposalId??null,input.ai02?.proposalVersion??null,input.ai02?.step??null,reviewerId,key,hash]);
   if(!written.rows.length){
    const {rows}=await client.query<{id:string;content_hash:string}>(`SELECT id,content_hash FROM public.prisma_radar_improvements
      WHERE tenant_id=$1 AND objective_id=$2 AND assessment_id=$3 AND created_by=$4 AND idempotency_key=$5`,
     [tenantId,objective,assessmentId,reviewerId,key]);
    if(rows[0]?.content_hash!==hash)throw new RadarGateError(409,"idempotency_conflict");
    return {id:rows[0].id,replayed:true};
   }
   await client.query(`INSERT INTO public.evolve_audit(tenant_id,objective_id,entity_id,actor_id,event_type,payload)
      VALUES($1,$2,$3,$4,'prisma.improvement.proposed',$5::jsonb)`,[tenantId,objective,id,reviewerId,
      JSON.stringify({assessmentId,criterionId:input.criterionId,evidenceId,front:input.front,ai02:input.ai02,executionAuthorized:false})]);
   return {id,replayed:false};
  }),
  plan:(assessmentId:string)=>inAssessment(assessmentId,async(client,radar)=>{
   const {rows}=await client.query<Stored>(`SELECT ${cols} FROM public.prisma_radar_improvements
    WHERE tenant_id=$1 AND objective_id=$2 AND assessment_id=$3 ORDER BY created_at,id LIMIT 501`,[tenantId,objective,assessmentId]);
   if(rows.length>500)throw new RadarGateError(409,"plan_too_large");
   const items:PlanItem[]=[];
   for(const row of rows){
    if(await evidence(client,radar,row.criterion_id,row.evidence_ref)!==row.evidence_id)
     throw new RadarGateError(409,"plan_evidence_no_longer_available");
    const ai02=asLink(row), report=ai02?await architecture(client,ai02,row.evidence_ref):null;
    items.push({id:row.id,criterionId:row.criterion_id,evidenceId:row.evidence_id,evidenceRef:row.evidence_ref,pain:row.pain,
      action:row.action,benefit:row.benefit,additionalBenefit:row.additional_benefit,front:row.front,ai02,
      ai02State:report?.state??(ai02?"stale":"not_requested"),advice:report?.advice??null});
   }
   const {processId,scope,periodStart,periodEnd,modelVersion,calculationVersion}=radar;
   const caseSources=new Set((await client.query<{source_ref:string}>(`SELECT e.source_ref
     FROM public.evolve_evidence e JOIN public.f1_assess_objective_evidence f
       ON f.tenant_id=e.tenant_id AND f.objective_id=e.objective_id AND f.evidence_ref=e.source_ref AND f.active
     WHERE e.tenant_id=$1 AND e.objective_id=$2 AND e.case_id=$3 GROUP BY e.source_ref HAVING count(*)=1`,
     [tenantId,objective,radar.processId])).rows.map(row=>row.source_ref));
   const sources=radar.dimensions.flatMap(d=>d.criteria.flatMap(c=>!radar.rationaleByCriterion[c.id]?[]:
     (radar.evidenceByCriterion[c.id]??[]).filter(ref=>caseSources.has(ref)).map(ref=>({criterionId:c.id,evidenceRef:ref}))));
   return {context:{assessmentId,processId,scope,periodStart,periodEnd,modelVersion,calculationVersion},items,sources};
  }),
  assertHandoff:(assessmentId:string,opportunityId:string,proposalId:string,version:number)=>inAssessment(assessmentId,async(client,radar)=>{
   const {rows}=await client.query<Stored>(`SELECT ${cols} FROM public.prisma_radar_improvements
    WHERE tenant_id=$1 AND objective_id=$2 AND assessment_id=$3 AND id=$4`,[tenantId,objective,assessmentId,opportunityId]);
   const row=rows[0],link=row?asLink(row):null;
   if(!row||row.front!=="tecnologia"||!link||link.proposalId!==proposalId||link.proposalVersion!==version||
      await evidence(client,radar,row.criterion_id,row.evidence_ref)!==row.evidence_id||
      (await architecture(client,link,row.evidence_ref))?.state!=="awaiting_report")
    throw new RadarGateError(409,"ai02_handoff_not_eligible");
  }),
 };
}
