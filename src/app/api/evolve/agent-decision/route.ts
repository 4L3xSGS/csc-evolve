/** Authenticated proposals and human decisions. The local synthetic model emits draft text only; no operational actions. */
import "server-only";
import { Pool } from "pg";
import { auth0 } from "@/lib/auth0";
import { createScopedPgTransactionRunner, type PgScopedPool } from "@/lib/assess-review-pg-runner";
import { createF1AssessAuthorizationAdapters } from "@/lib/assess-review-f1-postgres";
import { prepareIntegratedDecision } from "@/lib/integrated-agent-decision";
import { prepareSupervisedOrchestration } from "@/lib/supervised-orchestration";
import { explainMethodDecision } from "@/lib/method-decision-explanation";
import { A3DomainError, createA3ProposalStore, isA3ProposalId, parseA3Review } from "@/lib/evolve-a3-postgres";
import { DesignerBusyError, generateNextDropProposal, NEXTDROP_OBJECTIVE_ID, NEXTDROP_PLAN } from "@/lib/nextdrop-process-designer";
import { reviewNextDropDesign } from "@/lib/nextdrop-quality-reviewer";
import { buildImprovementWorkbook } from "@/lib/nextdrop-improvement-xls";
import { architectNextDropAutomation } from "@/lib/nextdrop-automation-architect";
import { planNextDropImplementation } from "@/lib/nextdrop-implementation-planner";
import { createImprovementStore } from "@/lib/prisma/improvement-postgres";
import { createPrismaStore, RadarGateError } from "@/lib/prisma/radar-postgres";
import { isUuid } from "@/lib/prisma/radar-contract";
import { CALCULATION_VERSION } from "@/lib/prisma/catalog";
import type { MethodRequest } from "@/lib/method-intelligence";
import type { JourneyPhase } from "@/lib/agent-orchestration";

export const runtime = "nodejs";
const json = (status: number, payload: Record<string, unknown>) =>
  Response.json(payload,{ status, headers: { "cache-control": "no-store" } });
const valid = (x: unknown): x is string => typeof x === "string" && x.trim().length > 0 && x.length <= 256;
const isRecord = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const limit = 16384;
const forbidden = ["tenantId","actorId","auth0Subject","reviewerId","approvedByHuman","authenticatedTenantId","evidence","executionAuthorized"];

async function readJson(request: Request) {
  const length = request.headers.get("content-length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > limit)) return json(413,{error:"Payload too large"});
  const reader = request.body?.getReader();
  if (!reader) return json(400,{error:"Invalid JSON"});
  try {
    const decoder = new TextDecoder("utf-8",{fatal:true});
    let size = 0;
    let raw = "";
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => undefined);
        return json(413,{error:"Payload too large"});
      }
      raw += decoder.decode(part.value,{stream:true});
    }
    const body: unknown = JSON.parse(raw + decoder.decode());
    return isRecord(body) ? body : json(400,{error:"Invalid payload"});
  } catch { return json(400,{error:"Invalid JSON"}); }
  finally { reader.releaseLock(); }
}

async function handle(request: Request, operation: "create" | "get" | "review"): Promise<Response> {
  if (process.env.EVOLVE_AGENT_DECISION_HTTP_ENABLED !== "true")
    return json(503,{error:"Agent decision disabled"});
  const origin = process.env.ASSESS_REVIEW_ALLOWED_ORIGIN;
  const databaseUrl = process.env.ASSESS_REVIEW_DATABASE_URL;
  if (!origin?.startsWith("https://") || !databaseUrl) return json(503,{error:"Service unavailable"});
  const suppliedOrigin = request.headers.get("origin");
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
      (operation !== "get" && suppliedOrigin !== origin) ||
      (suppliedOrigin && suppliedOrigin !== origin)) return json(403,{error:"Origin denied"});
  if (operation !== "get" && request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json")
    return json(415,{error:"JSON required"});
  const params = new URL(request.url).searchParams;
  const objectiveId = params.get("objectiveId");
  if (!valid(objectiveId)) return json(400,{error:"Objective required"});
  const proposalId = params.get("proposalId");
  const format=params.get("format");
  const exportPlan=operation==="get" && format==="improvement-xls";
  if(format!==null&&!exportPlan)return json(400,{error:"Unknown export format"});
  if(exportPlan&&objectiveId!==NEXTDROP_OBJECTIVE_ID)return json(400,{error:"Only NextDrop can be exported"});
  if (operation === "get" && !isA3ProposalId(proposalId)) return json(400,{error:"Proposal required"});

  const body = operation === "get" ? null : await readJson(request);
  if (body instanceof Response) return body;
  if (body && forbidden.some(key => Object.hasOwn(body,key))) return json(403,{error:"Identity and evidence authority fields forbidden"});
  const pool = new Pool({connectionString:databaseUrl,max:5,connectionTimeoutMillis:3000});
  try {
    const subject = (await auth0.getSession())?.user?.sub;
    if (!valid(subject)) return json(401,{error:"Unauthorized"});
    const runner = createScopedPgTransactionRunner(pool as unknown as PgScopedPool);
    const f1 = createF1AssessAuthorizationAdapters(runner);
    const membership = await f1.membership.resolveReviewMembership(subject);
    if (!membership?.permissions.includes("assess:review")) return json(403,{error:"Forbidden"});
    const principal = {auth0Subject:subject,tenantId:membership.tenantId,objectiveId,actorId:membership.reviewerId};
    const store = createA3ProposalStore(runner);

    const qualityEnabled=process.env.EVOLVE_QUALITY_REVIEWER_PILOT_ENABLED === "true";
    const plannerEnabled=process.env.EVOLVE_IMPLEMENTATION_PLANNER_PILOT_ENABLED==="true";
    const architectureEnabled=process.env.EVOLVE_AUTOMATION_ARCHITECT_PILOT_ENABLED==="true";
    if(exportPlan){
      if(!architectureEnabled)return json(503,{error:"Automation Architect pilot disabled"});
      const proposal=await store.get(principal,proposalId!,false,false,true);
      const report=proposal.architecture;
      if(!report||proposal.status!=="approved"||report.approvedVersion!==proposal.version||
         report.qualityVersion!==proposal.version-1||report.executionAuthorized!==false)
        return json(409,{error:"A current advisory report is required"});
      const bytes=buildImprovementWorkbook(proposal.proposalId,report);
      return new Response(Uint8Array.from(bytes),{headers:{
        "Content-Type":"application/vnd.ms-excel","Content-Disposition":'attachment; filename="EVOLVE-Plano-de-Melhorias.xls"',
        "Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
    }
    if (operation === "get") return json(200,await store.get(principal,proposalId!,qualityEnabled,plannerEnabled,architectureEnabled));
    if(operation==="create" && body?.pilot==="nextdrop-automation-architect"){
      const linked=Object.hasOwn(body,"prismaAssessmentId")||Object.hasOwn(body,"prismaOpportunityId");
      const keys=linked?["pilot","proposalId","expectedVersion","prismaAssessmentId","prismaOpportunityId"]:["pilot","proposalId","expectedVersion"];
      if(objectiveId!==NEXTDROP_OBJECTIVE_ID || Object.keys(body).some(key=>!keys.includes(key)) ||
         !isA3ProposalId(body.proposalId)||typeof body.expectedVersion!=="number"||
         !Number.isSafeInteger(body.expectedVersion)||body.expectedVersion<1||
         (linked&&(!isUuid(body.prismaAssessmentId)||!isUuid(body.prismaOpportunityId))))
        return json(400,{error:"Invalid NextDrop architecture request"});
      if(!architectureEnabled)return json(503,{error:"Automation Architect pilot disabled"});
      const handoff=async()=>{
        if(!linked)return;
        if(process.env.EVOLVE_PRISMA_RADAR_PILOT_ENABLED!=="true"||process.env.EVOLVE_PRISMA_IMPROVEMENTS_ENABLED!=="true")
          throw new RadarGateError(503,"PRISMA handoff disabled");
        const prisma=createPrismaStore(runner,membership,objectiveId,process.env.EVOLVE_PRISMA_REVIEW_CALCULATION_VERSION===CALCULATION_VERSION);
        await createImprovementStore(prisma,membership,objectiveId).assertHandoff(
          body.prismaAssessmentId as string,body.prismaOpportunityId as string,body.proposalId as string,body.expectedVersion as number);
      };
      await handoff();
      const input=await store.getArchitectureInput(principal,body.proposalId,body.expectedVersion);
      const report=await architectNextDropAutomation(input,process.env.EVOLVE_PROCESS_DESIGNER_LOCAL_PORT,
        process.env.EVOLVE_PROCESS_DESIGNER_MODEL);
      await handoff();
      return json(200,await store.saveArchitecture(principal,body.proposalId,report));
    }
    if(operation==="create" && body?.pilot==="nextdrop-implementation-planner"){
      if(objectiveId!==NEXTDROP_OBJECTIVE_ID || Object.keys(body).length!==3 ||
         !isA3ProposalId(body.proposalId)||typeof body.expectedVersion!=="number"||
         !Number.isSafeInteger(body.expectedVersion)||body.expectedVersion<1)
        return json(400,{error:"Invalid NextDrop plan request"});
      if(!plannerEnabled)return json(503,{error:"Implementation Planner pilot disabled"});
      const input=await store.getImplementationInput(principal,body.proposalId,body.expectedVersion);
      const plan=await planNextDropImplementation(input,process.env.EVOLVE_PROCESS_DESIGNER_LOCAL_PORT,
        process.env.EVOLVE_PROCESS_DESIGNER_MODEL);
      return json(200,await store.saveImplementation(principal,body.proposalId,plan));
    }
    if (operation==="create" && body?.pilot==="nextdrop-quality-reviewer") {
      if (objectiveId!==NEXTDROP_OBJECTIVE_ID || Object.keys(body).length!==3 ||
          !isA3ProposalId(body.proposalId) || typeof body.expectedVersion!=="number" ||
          !Number.isSafeInteger(body.expectedVersion) || body.expectedVersion<1)
        return json(400,{error:"Invalid NextDrop quality review request"});
      if (!qualityEnabled) return json(503,{error:"Quality Reviewer pilot disabled"});
      const design=await store.getQualityInput(principal,body.proposalId,body.expectedVersion);
      const report=await reviewNextDropDesign(design,body.expectedVersion,process.env.EVOLVE_PROCESS_DESIGNER_LOCAL_PORT,
        process.env.EVOLVE_PROCESS_DESIGNER_MODEL);
      return json(200,await store.saveQuality(principal,body.proposalId,report));
    }
    if (operation === "review") {
      const review = body && parseA3Review(body);
      return review ? json(200,await store.review(principal,review)) : json(400,{error:"Invalid review"});
    }
    const pilot = body?.pilot === "nextdrop-process-designer";
    if (body && Object.hasOwn(body,"pilot") &&
        (!pilot || Object.keys(body).length !== 1 || objectiveId !== NEXTDROP_OBJECTIVE_ID))
      return json(400,{error:"Invalid NextDrop pilot request"});
    if (pilot && process.env.EVOLVE_PROCESS_DESIGNER_PILOT_ENABLED !== "true")
      return json(503,{error:"NextDrop pilot disabled"});
    const draft = pilot ? NEXTDROP_PLAN : body;
    if (!draft || !valid(draft.objective) || typeof draft.phase !== "string" ||
        !["assess","execute","monitor","optimize"].includes(draft.phase) ||
        !Array.isArray(draft.evidenceRefs) || draft.evidenceRefs.length < 1 ||
        draft.evidenceRefs.length > 50 || !draft.evidenceRefs.every(valid) ||
        new Set(draft.evidenceRefs).size !== draft.evidenceRefs.length || !isRecord(draft.method))
      return json(400,{error:"Invalid decision request"});
    if (!["causal","prioritize","risk","model","improve","simple-action"].includes(draft.method.goal as string))
      return json(400,{error:"Invalid method goal"});
    if (!await f1.objectives.objectiveBelongsToTenantAndReviewer(membership.tenantId,objectiveId,membership.reviewerId))
      return json(403,{error:"Objective forbidden"});
    if (!await f1.evidence.evidenceBelongsToObjective(membership.tenantId,objectiveId,draft.evidenceRefs))
      return json(403,{error:"Evidence forbidden"});
    const input = { objectiveId, tenantId:membership.tenantId, authenticatedTenantId:membership.tenantId,
      objective:draft.objective, phase:draft.phase as JourneyPhase, evidenceRefs:draft.evidenceRefs,
      evidence:draft.evidenceRefs.map(ref=>({ref,verified:true})), approvedByHuman:false,
      method:draft.method as Omit<MethodRequest,"objective"> };
    const decision = prepareIntegratedDecision(input);
    if (decision.status === "blocked") return json(400,{error:"Decision blocked",issues:decision.issues});
    if (decision.status === "needs_evidence") return json(422,{error:"Additional information required",issues:decision.issues});
    const { governance } = prepareSupervisedOrchestration(input);
    const explanation = explainMethodDecision({...input.method,objective:input.objective});
    if (pilot && (decision.selectedAgents.length !== 1 || decision.selectedAgents[0] !== "process-designer"))
      return json(422,{error:"Process Designer not selected"});
    const design = pilot ? await generateNextDropProposal(
      process.env.EVOLVE_PROCESS_DESIGNER_LOCAL_PORT,process.env.EVOLVE_PROCESS_DESIGNER_MODEL) : undefined;
    return json(200,await store.create(principal,decision,{governance,explanation,...(design ? {design} : {})}));
  } catch (error) {
    if (error instanceof DesignerBusyError) return json(429,{error:"Pilot already generating a proposal"});
    if (error instanceof RadarGateError) return json(error.status,{error:error.code});
    if (error instanceof A3DomainError) return json(error.status,{error:error.message});
    return json(503,{error:"Decision service unavailable"});
  } finally { await pool.end(); }
}

export const POST = (request: Request) => handle(request,"create");
export const GET = (request: Request) => handle(request,"get");
export const PATCH = (request: Request) => handle(request,"review");
