import { randomUUID } from "node:crypto";
import type { PgTransactionClient, PgTransactionRunner } from "./assess-review-postgres";
import type { F1EvolvePrincipal } from "./evolve-f3-f4-postgres";
import { NEXTDROP_OBJECTIVE_ID, type DesignerProposal } from "./nextdrop-process-designer";
import type { ImplementationPlan } from "./nextdrop-implementation-planner";
import type { AutomationArchitecture } from "./nextdrop-automation-architect";
import type { QualityReport } from "./nextdrop-quality-reviewer";
import type { IntegratedDecision } from "./integrated-agent-decision";
import type { explainMethodDecision } from "./method-decision-explanation";
import type { SupervisedOrchestrationProposal } from "./supervised-orchestration";

const reviewStatuses = { approve: "approved", reject: "rejected", request_evidence: "needs_evidence" } as const;
export type A3Review = { proposalId: string; decision: keyof typeof reviewStatuses; expectedVersion: number; rationale: string };
type ProposalMeta = {
  design?: DesignerProposal;
  explanation: ReturnType<typeof explainMethodDecision>;
  governance: SupervisedOrchestrationProposal["governance"];
};
type Proposal = Omit<IntegratedDecision, "tenantId"> & ProposalMeta;
type ProposalState = "awaiting_human_review" | (typeof reviewStatuses)[keyof typeof reviewStatuses];
type Stored = { id: string; status: ProposalState; version: number; proposal: Proposal; evidence_refs: string[] };
const publicState = (p: Pick<Stored, "id" | "status" | "version">) =>
  ({ proposalId: p.id, status: p.status, version: p.version, executionAuthorized: false as const });

export class A3DomainError extends Error {
  constructor(readonly status: 403 | 404 | 409, message: string) { super(message); }
}

export function isA3ProposalId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function parseA3Review(data: Record<string, unknown>): A3Review | null {
  if (Object.keys(data).some(key => !["proposalId", "decision", "expectedVersion", "rationale"].includes(key)) ||
      !isA3ProposalId(data.proposalId) || typeof data.decision !== "string" ||
      !Object.hasOwn(reviewStatuses, data.decision) || typeof data.expectedVersion !== "number" ||
      !Number.isSafeInteger(data.expectedVersion) || data.expectedVersion < 1 ||
      typeof data.rationale !== "string" || !data.rationale.trim() || data.rationale.length > 256) return null;
  return { proposalId: data.proposalId, decision: data.decision as A3Review["decision"],
    expectedVersion: data.expectedVersion, rationale: data.rationale.trim() };
}

export function createA3ProposalStore(runner: PgTransactionRunner) {
  async function inScope<T>(p: F1EvolvePrincipal, fn: (client: PgTransactionClient) => Promise<T>): Promise<T> {
    return runner.transaction(p.tenantId, p.actorId, async client => {
      // Resolve the current active mapping again, this time inside the mutation/read transaction.
      await client.query("SELECT set_config('app.tenant_id','identity-lookup',true), set_config('app.actor_id',$1,true)", [p.auth0Subject]);
      const memberships = await client.query<{tenant_id: string; reviewer_id: string}>(
        `SELECT tenant_id,reviewer_id FROM f1_assess_memberships
          WHERE auth0_subject=$1 AND active AND can_review LIMIT 2`, [p.auth0Subject]);
      if (memberships.rows.length !== 1 || memberships.rows[0].tenant_id !== p.tenantId ||
          memberships.rows[0].reviewer_id !== p.actorId) throw new A3DomainError(403, "F1 access denied");
      await client.query(`SELECT set_config('app.tenant_id',$1,true),
        set_config('app.actor_id',$2,true),set_config('app.objective_id',$3,true)`,
      [p.tenantId, p.actorId, p.objectiveId]);
      const access = await client.query<{allowed: boolean}>(`SELECT EXISTS(
        SELECT 1 FROM f1_assess_objective_reviewers
        WHERE tenant_id=$1 AND objective_id=$2 AND reviewer_id=$3 AND active) AS allowed`,
      [p.tenantId, p.objectiveId, p.actorId]);
      if (access.rows[0]?.allowed !== true) throw new A3DomainError(403, "F1 objective access denied");
      return fn(client);
    });
  }

  async function assertEvidence(client: PgTransactionClient, p: F1EvolvePrincipal, refs: readonly string[]) {
    const result = await client.query<{matches: number}>(`SELECT count(DISTINCT evidence_ref)::int AS matches
      FROM f1_assess_objective_evidence WHERE tenant_id=$1 AND objective_id=$2
      AND evidence_ref=ANY($3::text[]) AND active`, [p.tenantId, p.objectiveId, refs]);
    if (!refs.length || result.rows[0]?.matches !== refs.length) throw new A3DomainError(403, "Evidence forbidden");
  }

  async function load(client: PgTransactionClient, p: F1EvolvePrincipal, id: string, lock=false): Promise<Stored> {
    if (!isA3ProposalId(id)) throw new A3DomainError(404, "Proposal not found");
    const found = await client.query<Stored>(`SELECT id,status,version,proposal,evidence_refs
      FROM evolve_agent_proposals WHERE id=$1 AND tenant_id=$2 AND objective_id=$3 ${lock ? "FOR UPDATE" : ""}`,
    [id, p.tenantId, p.objectiveId]);
    if (!found.rows[0]) throw new A3DomainError(404, "Proposal not found");
    return found.rows[0];
  }

  async function audit(client: PgTransactionClient, p: F1EvolvePrincipal, id: string, event: string, payload: object) {
    await client.query(`INSERT INTO evolve_audit(tenant_id,objective_id,entity_id,actor_id,event_type,payload)
      VALUES($1,$2,$3,$4,$5,$6::jsonb)`, [p.tenantId,p.objectiveId,id,p.actorId,event,JSON.stringify(payload)]);
  }

  async function readQuality(client:PgTransactionClient,p:F1EvolvePrincipal,id:string) {
    const found=await client.query<{report:QualityReport}>(`SELECT report FROM evolve_agent_quality_reports
      WHERE tenant_id=$1 AND objective_id=$2 AND proposal_id=$3`,[p.tenantId,p.objectiveId,id]);
    return found.rows[0]?.report;
  }

  function assertReviewable(p:F1EvolvePrincipal, record:Stored, version:number):DesignerProposal {
    const design=record.proposal.design;
    if (p.objectiveId!==NEXTDROP_OBJECTIVE_ID || record.proposal.plan?.phase!=="execute" ||
        design?.agent!=="process-designer" || design.caseLabel!=="NextDrop (fictício)")
      throw new A3DomainError(409,"Only NextDrop Execute designs can be evaluated");
    if (record.status!=="awaiting_human_review" || record.version!==version)
      throw new A3DomainError(409,"Proposal version changed");
    return design;
  }

  async function readImplementation(client:PgTransactionClient,p:F1EvolvePrincipal,id:string) {
    const found=await client.query<{plan:ImplementationPlan}>(`SELECT plan FROM evolve_agent_implementation_plans
      WHERE tenant_id=$1 AND objective_id=$2 AND proposal_id=$3`,[p.tenantId,p.objectiveId,id]);
    return found.rows[0]?.plan;
  }

  async function readArchitecture(client:PgTransactionClient,p:F1EvolvePrincipal,id:string) {
    const found=await client.query<{report:AutomationArchitecture}>(`SELECT report FROM evolve_agent_automation_architectures
      WHERE tenant_id=$1 AND objective_id=$2 AND proposal_id=$3`,[p.tenantId,p.objectiveId,id]);
    return found.rows[0]?.report;
  }

  async function implementationInput(client:PgTransactionClient,p:F1EvolvePrincipal,record:Stored,version:number){
    const design=record.proposal.design;
    if(p.objectiveId!==NEXTDROP_OBJECTIVE_ID || record.proposal.plan?.phase!=="execute" ||
       record.status!=="approved"||record.version!==version||design?.caseLabel!=="NextDrop (fictício)"||
       design.agent!=="process-designer") throw new A3DomainError(409,"An approved NextDrop design at this version is required");
    await assertEvidence(client,p,record.evidence_refs);
    const quality=await readQuality(client,p,record.id);
    if(!quality||quality.reviewedVersion!==version-1)throw new A3DomainError(409,"A matching quality review is required");
    return {design,quality,version};
  }

  return {
    create(p: F1EvolvePrincipal, decision: IntegratedDecision, meta: ProposalMeta) {
      return inScope(p, async client => {
        if (decision.tenantId !== p.tenantId || decision.objectiveId !== p.objectiveId ||
            decision.status !== "awaiting_human_review" || !decision.plan || decision.executionAuthorized !== false)
          throw new A3DomainError(403, "Proposal outside authorized scope");
        await assertEvidence(client,p,decision.evidenceRefs);
        const id = randomUUID();
        const { tenantId: _, ...proposal } = decision;
        const persisted = { ...proposal, ...meta };
        void _;
        const result = await client.query<Pick<Stored,"id"|"status"|"version">>(`INSERT INTO evolve_agent_proposals
          (id,tenant_id,objective_id,proposer_id,phase,proposal,evidence_refs)
          VALUES($1,$2,$3,$4,$5,$6::jsonb,$7::text[]) RETURNING id,status,version`,
        [id,p.tenantId,p.objectiveId,p.actorId,decision.plan.phase,JSON.stringify(persisted),decision.evidenceRefs]);
        if (!result.rows[0]) throw new Error("A3 proposal persistence failed");
        const state = publicState(result.rows[0]);
        await audit(client,p,id,"agents.decision.proposed",{ phase:decision.plan.phase,
          methods:decision.methods?.selectedMethods,agents:decision.selectedAgents,evidenceRefs:decision.evidenceRefs,
          rationale:decision.rationale,rejectedAlternatives:decision.rejectedAlternatives,
          ...(meta.design ? { design:{agent:meta.design.agent,model:meta.design.model,caseLabel:meta.design.caseLabel} } : {}),...state });
        return { ...persisted, ...state };
      });
    },
    get(p: F1EvolvePrincipal, id: string, includeQuality=false, includeImplementation=false, includeArchitecture=false) {
      return inScope(p, async client => {
        const record = await load(client,p,id);
        await assertEvidence(client,p,record.evidence_refs);
        const quality=(includeQuality||includeImplementation||includeArchitecture) && record.proposal.design ? await readQuality(client,p,id) : undefined;
        const implementation=includeImplementation&&quality ? await readImplementation(client,p,id) : undefined;
        const architecture=includeArchitecture&&quality&&record.status==="approved" ? await readArchitecture(client,p,id) : undefined;
        return { ...record.proposal, ...publicState(record), ...(quality ? {quality} : {}), ...(architecture ? {architecture} : {}),
          ...(implementation ? {implementation} : {}) };
      });
    },
    getQualityInput(p:F1EvolvePrincipal,id:string,version:number) {
      return inScope(p,async client=>{
        const record=await load(client,p,id);
        const design=assertReviewable(p,record,version);
        await assertEvidence(client,p,record.evidence_refs);
        if (await readQuality(client,p,id)) throw new A3DomainError(409,"Proposal already evaluated");
        return design;
      });
    },
    saveQuality(p:F1EvolvePrincipal,id:string,report:QualityReport) {
      return inScope(p,async client=>{
        const record=await load(client,p,id,true);
        assertReviewable(p,record,report.reviewedVersion);
        await assertEvidence(client,p,record.evidence_refs);
        const inserted=await client.query<{proposal_id:string}>(`INSERT INTO evolve_agent_quality_reports
          (tenant_id,objective_id,proposal_id,actor_id,proposal_version,report)
          VALUES ($1,$2,$3,$4,$5,$6::jsonb)
          ON CONFLICT (tenant_id,objective_id,proposal_id) DO NOTHING RETURNING proposal_id`,
          [p.tenantId,p.objectiveId,id,p.actorId,report.reviewedVersion,JSON.stringify(report)]);
        if (!inserted.rows.length) throw new A3DomainError(409,"Proposal already evaluated");
        await audit(client,p,id,"agents.quality.reviewed",{agent:report.agent,model:report.model,
          reviewedVersion:report.reviewedVersion,primarySourceRefs:report.steps.map(s=>s.primarySource?.ref??null),
          humanDecisionRequired:true,executionAuthorized:false});
        return {...record.proposal,...publicState(record),quality:report};
      });
    },
    getArchitectureInput(p:F1EvolvePrincipal,id:string,version:number) {
      return inScope(p,async client=>{
        const input=await implementationInput(client,p,await load(client,p,id),version);
        if(await readArchitecture(client,p,id))throw new A3DomainError(409,"Architecture already exists");
        return input;
      });
    },
    saveArchitecture(p:F1EvolvePrincipal,id:string,report:AutomationArchitecture) {
      return inScope(p,async client=>{
        const record=await load(client,p,id,true);
        const {quality}=await implementationInput(client,p,record,report.approvedVersion);
        const inserted=await client.query<{proposal_id:string}>(`INSERT INTO evolve_agent_automation_architectures
          (tenant_id,objective_id,proposal_id,actor_id,proposal_version,report)
          VALUES ($1,$2,$3,$4,$5,$6::jsonb)
          ON CONFLICT (tenant_id,objective_id,proposal_id) DO NOTHING RETURNING proposal_id`,
          [p.tenantId,p.objectiveId,id,p.actorId,report.approvedVersion,JSON.stringify(report)]);
        if(!inserted.rows.length)throw new A3DomainError(409,"Architecture already exists");
        await audit(client,p,id,"agents.automation.architecture_drafted",{agent:report.agent,model:report.model,
          approvedVersion:report.approvedVersion,qualityVersion:report.qualityVersion,status:report.status,
          decisions:report.steps.map(({step,choice,evidenceRef})=>({step,choice,evidenceRef})),executionAuthorized:false});
        return {...record.proposal,...publicState(record),quality,architecture:report};
      });
    },
    getImplementationInput(p:F1EvolvePrincipal,id:string,version:number) {
      return inScope(p,async client=>{
        const input=await implementationInput(client,p,await load(client,p,id),version);
        if(await readImplementation(client,p,id))throw new A3DomainError(409,"Implementation plan already exists");
        return input;
      });
    },
    saveImplementation(p:F1EvolvePrincipal,id:string,plan:ImplementationPlan) {
      return inScope(p,async client=>{
        const record=await load(client,p,id,true);
        const {quality}=await implementationInput(client,p,record,plan.approvedVersion);
        const inserted=await client.query<{proposal_id:string}>(`INSERT INTO evolve_agent_implementation_plans
          (tenant_id,objective_id,proposal_id,actor_id,proposal_version,plan)
          VALUES ($1,$2,$3,$4,$5,$6::jsonb)
          ON CONFLICT (tenant_id,objective_id,proposal_id) DO NOTHING RETURNING proposal_id`,
          [p.tenantId,p.objectiveId,id,p.actorId,plan.approvedVersion,JSON.stringify(plan)]);
        if(!inserted.rows.length)throw new A3DomainError(409,"Implementation plan already exists");
        await audit(client,p,id,"agents.implementation.drafted",{agent:plan.agent,model:plan.model,
          approvedVersion:plan.approvedVersion,qualityVersion:plan.qualityVersion,status:plan.status,
          stepIds:plan.steps.map(s=>s.id),executionAuthorized:false});
        return {...record.proposal,...publicState(record),quality,implementation:plan};
      });
    },
    review(p: F1EvolvePrincipal, input: A3Review) {
      return inScope(p, async client => {
        const review = parseA3Review(input);
        if (!review) throw new A3DomainError(409, "Invalid review");
        const record = await load(client,p,review.proposalId);
        if (review.decision === "approve") await assertEvidence(client,p,record.evidence_refs);
        const changed = await client.query<Pick<Stored,"id"|"status"|"version">>(`UPDATE evolve_agent_proposals
          SET status=$1,version=version+1 WHERE id=$2 AND tenant_id=$3 AND objective_id=$4 AND version=$5
          AND status='awaiting_human_review' RETURNING id,status,version`,
        [reviewStatuses[review.decision],record.id,p.tenantId,p.objectiveId,review.expectedVersion]);
        if (!changed.rows[0]) throw new A3DomainError(409, "Review conflict");
        const state = publicState(changed.rows[0]);
        await audit(client,p,record.id,"agents.decision.reviewed",{
          decision:review.decision,rationale:review.rationale,evidenceRefs:record.evidence_refs,...state });
        return state;
      });
    }
  };
}
