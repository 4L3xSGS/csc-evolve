import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import pg from "pg";
function load(name) {
 const src=readFileSync(new URL("../../src/lib/"+name+".ts",import.meta.url),"utf8");
 const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 const mod={exports:{}};new Function("require","module","exports",js)(()=>({}),mod,mod.exports);return mod.exports;
}
const {createEvolveF3F4Postgres}=load("evolve-f3-f4-postgres");
const admin=new pg.Pool({connectionString:process.env.PG_ADMIN_URL});
const runtime=new pg.Pool({connectionString:process.env.PG_RUNTIME_URL});
const adapter=createEvolveF3F4Postgres(runtime);
const principal={auth0Subject:"auth0|evolve-a",tenantId:"f1-tenant-a",objectiveId:"f1-obj-a",actorId:"f1-reviewer-a"};
test.after(async()=>{await runtime.end();await admin.end();});
test("PG16 F3 creates scoped case with audit",async()=>{
 assert.equal(await adapter.createAssessCase(principal,{id:"evolve-case-created",title:"NextDrop diagnostic"}),"evolve-case-created");
 const r=await admin.query("SELECT count(*)::int AS n FROM evolve_audit WHERE entity_id='evolve-case-created'");
 assert.equal(r.rows[0].n,1);
});
test("PG16 F4 requires approved case and writes audit atomically",async()=>{
 assert.equal(await adapter.createExecuteAction(principal,{id:"evolve-action-created",caseId:"evolve-approved-a",description:"Review routing",ownerId:"f1-reviewer-a"}),"evolve-action-created");
 await assert.rejects(adapter.createExecuteAction(principal,{id:"evolve-action-rejected",caseId:"evolve-draft-a",description:"Should fail",ownerId:"f1-reviewer-a"}));
 const r=await admin.query("SELECT count(*)::int AS n FROM evolve_audit WHERE entity_id='evolve-action-rejected'");
 assert.equal(r.rows[0].n,0);
});
test("PG16 rejects unauthorized F1 objective and tenant",async()=>{
 await assert.rejects(adapter.createAssessCase({...principal,actorId:"f1-reviewer-other"},{id:"evolve-denied-actor",title:"Denied"}));
 await assert.rejects(adapter.createAssessCase({...principal,tenantId:"f1-tenant-b"},{id:"evolve-denied-tenant",title:"Denied"}));
});
test("PG16 FORCE RLS hides F3-F6 rows without context",async()=>{
 const client=await runtime.connect();
 try {
  for(const table of ["evolve_cases","evolve_evidence","evolve_actions","evolve_audit","evolve_metrics","evolve_observations","evolve_optimizations"]){
   const r=await client.query("SELECT count(*)::int AS n FROM "+table);
   assert.equal(r.rows[0].n,0,table);
  }
 }finally{client.release();}
});
test("PG16 scope filters indicators and optimization",async()=>{
 const client=await runtime.connect();
 try{
  await client.query("BEGIN");
  await client.query("SELECT set_config('app.tenant_id',$1,true)",[principal.tenantId]);
  await client.query("SELECT set_config('app.objective_id',$1,true)",[principal.objectiveId]);
  for(const table of ["evolve_metrics","evolve_observations","evolve_optimizations"]){
   const r=await client.query("SELECT count(*)::int AS n FROM "+table);
   assert.equal(r.rows[0].n,1,table);
  }
  await assert.rejects(client.query("INSERT INTO evolve_cases(id,tenant_id,objective_id,title,phase,status,created_by) VALUES('cross-tenant-denied','f1-tenant-b','f1-obj-a','Denied','assess','draft','actor')"));
  await client.query("ROLLBACK");
 }finally{client.release();}
});

const {createEvolveF5F6Postgres}=load("evolve-f5-f6-postgres");
const monitoring=createEvolveF5F6Postgres(runtime);
test("PG16 F5 persists scoped KPI and authorized observation with audit",async()=>{
 assert.equal(await monitoring.createMetric(principal,{id:"evolve-new-metric",caseId:"evolve-approved-a",name:"SLA",unit:"%",baseline:86,target:95,direction:"increase"}),"evolve-new-metric");
 assert.equal(await monitoring.recordObservation(principal,{id:"evolve-new-observation",metricId:"evolve-new-metric",value:90,sourceRef:"evolve-observation-source",measuredAt:"2026-11-09T12:00:00Z"}),"evolve-new-observation");
 const r=await admin.query("SELECT count(*)::int AS n FROM evolve_audit WHERE entity_id IN ('evolve-new-metric','evolve-new-observation')");
 assert.equal(r.rows[0].n,2);
});
test("PG16 F5 rejects unregistered evidence and rolls back",async()=>{
 await assert.rejects(monitoring.recordObservation(principal,{id:"evolve-denied-observation",metricId:"evolve-sla-a",value:91,sourceRef:"unregistered",measuredAt:"2026-11-09T12:00:00Z"}));
 const r=await admin.query("SELECT count(*)::int AS n FROM evolve_observations WHERE id='evolve-denied-observation'");
 assert.equal(r.rows[0].n,0);
});
test("PG16 F6 persists only a proposed optimization, with audit",async()=>{
 assert.equal(await monitoring.proposeOptimization(principal,{id:"evolve-new-opt",caseId:"evolve-approved-a",observationId:"evolve-new-observation",rationale:"Review SLA recovery"}),"evolve-new-opt");
 const r=await admin.query("SELECT decision FROM evolve_optimizations WHERE id='evolve-new-opt'");
 assert.equal(r.rows[0].decision,"proposed");
 await assert.rejects(monitoring.proposeOptimization(principal,{id:"evolve-denied-opt",caseId:"evolve-draft-a",observationId:"evolve-new-observation",rationale:"Not approved"}));
});

test("PG16 F3 persists only authorized evidence with its case",async()=>{
 const id=await adapter.createAssessCase(principal,{id:"evolve-evidence-case",title:"Evidence-based diagnostic",evidenceRefs:["evolve-observation-source"]});
 assert.equal(id,"evolve-evidence-case");
 const r=await admin.query("SELECT source_ref FROM evolve_evidence WHERE case_id=$1",["evolve-evidence-case"]);
 assert.deepEqual(r.rows.map(x=>x.source_ref),["evolve-observation-source"]);
 await assert.rejects(adapter.createAssessCase(principal,{id:"evolve-bad-evidence-case",title:"Denied evidence",evidenceRefs:["missing-source"]}));
 const absent=await admin.query("SELECT count(*)::int AS n FROM evolve_cases WHERE id='evolve-bad-evidence-case'");
 assert.equal(absent.rows[0].n,0);
});


test("NextDrop integrated F3→F4→F5→F6→F3 with fixture-only human decisions and audit",async()=>{
 const prefix="nextdrop-integration";
 const caseId=prefix+"-assess";
 const actionId=prefix+"-execute";
 const metricId=prefix+"-sla";
 const observationId=prefix+"-observation";
 const proposalId=prefix+"-proposal";
 const nextCaseId=prefix+"-reassess";
 // Evidence belongs to the authorized F1 objective.
 assert.equal(await adapter.createAssessCase(principal,{id:caseId,title:"NextDrop: SLA 86% vs target 95%",evidenceRefs:["evolve-observation-source"]}),caseId);
 await assert.rejects(adapter.createExecuteAction(principal,{id:prefix+"-early-action",caseId,description:"Premature execution",ownerId:principal.actorId}));
 const early=await admin.query("SELECT count(*)::int AS n FROM evolve_actions WHERE id=$1",[prefix+"-early-action"]);
 assert.equal(early.rows[0].n,0);
 // Simulated human approval in disposable CI fixture; not a production approval endpoint.
 const approvalClient=await admin.connect();
 await approvalClient.query("BEGIN");
 try{
  const approved=await approvalClient.query("UPDATE evolve_cases SET status='approved',version=version+1 WHERE id=$1 AND status='draft' RETURNING id",[caseId]);
  assert.equal(approved.rowCount,1);
  await approvalClient.query("INSERT INTO evolve_audit(tenant_id,objective_id,entity_id,actor_id,event_type,payload) VALUES($1,$2,$3,$4,$5,$6::jsonb)",[principal.tenantId,principal.objectiveId,caseId,"ci-fixture-human-reviewer","assess.case.approved",JSON.stringify({testFixture:true})]);
  await approvalClient.query("COMMIT");
 }catch(e){await approvalClient.query("ROLLBACK");throw e;}finally{approvalClient.release();}
 assert.equal(await adapter.createExecuteAction(principal,{id:actionId,caseId,description:"Improve NextDrop routing and receiving",ownerId:principal.actorId}),actionId);
 assert.equal(await monitoring.createMetric(principal,{id:metricId,caseId,name:"On-time SLA",unit:"%",baseline:86,target:95,direction:"increase"}),metricId);
 assert.equal(await monitoring.recordObservation(principal,{id:observationId,metricId,value:90,sourceRef:"evolve-observation-source",measuredAt:"2026-11-09T12:00:00Z"}),observationId);
 assert.equal(await monitoring.proposeOptimization(principal,{id:proposalId,caseId,observationId,rationale:"Measured SLA 90% remains below target 95%; reassess bottlenecks"}),proposalId);
 const before=await admin.query("SELECT decision FROM evolve_optimizations WHERE id=$1",[proposalId]);
 assert.equal(before.rows[0].decision,"proposed");
 // Fixture-only decision with explicit audit.
 const optimizationClient=await admin.connect();
 await optimizationClient.query("BEGIN");
 try{
  const approved=await optimizationClient.query("UPDATE evolve_optimizations SET decision='approved' WHERE id=$1 AND decision='proposed' RETURNING id",[proposalId]);
  assert.equal(approved.rowCount,1);
  await optimizationClient.query("INSERT INTO evolve_audit(tenant_id,objective_id,entity_id,actor_id,event_type,payload) VALUES($1,$2,$3,$4,$5,$6::jsonb)",[principal.tenantId,principal.objectiveId,proposalId,"ci-fixture-human-reviewer","optimize.proposal.approved",JSON.stringify({testFixture:true})]);
  await optimizationClient.query("COMMIT");
 }catch(e){await optimizationClient.query("ROLLBACK");throw e;}finally{optimizationClient.release();}
 assert.equal(await adapter.createAssessCase(principal,{id:nextCaseId,sourceOptimizationId:proposalId,title:"NextDrop: next ASSESS iteration",evidenceRefs:["evolve-observation-source"]}),nextCaseId);
 const audit=await admin.query("SELECT entity_id,event_type,actor_id FROM evolve_audit WHERE entity_id=ANY($1::text[]) ORDER BY id",[ [caseId,actionId,metricId,observationId,proposalId,nextCaseId] ]);
 assert.deepEqual(audit.rows.map(r=>r.event_type),[
  "assess.case.created","assess.case.approved","execute.action.created",
  "monitor.metric.created","monitor.observation.recorded",
  "optimize.proposal.created","optimize.proposal.approved","assess.case.created"
 ]);
 assert.equal(audit.rows.filter(r=>r.actor_id==="ci-fixture-human-reviewer").length,2);
 const next=await admin.query("SELECT status FROM evolve_cases WHERE id=$1",[nextCaseId]);
 assert.equal(next.rows[0].status,"draft");
});


const {handleEvolveF3F4Post}=load("evolve-f3-f4-http");
const {handleMonitorOptimizePost}=load("evolve-f5-f6-http");
const origin="https://evolve.test.invalid";
function httpRequest(operation,payload,options={}){
 return new Request("https://evolve.test.invalid/api/evolve/"+(operation.startsWith("monitor.")||operation.startsWith("optimize.")?"monitor-optimize":"lifecycle")+"?objectiveId=f1-obj-a",{
  method:"POST",headers:{"origin":options.origin??origin,"content-type":"application/json","sec-fetch-site":options.site??"same-origin"},
  body:JSON.stringify({operation,...payload})
 });
}
const f34={allowedOrigins:[origin],authenticate:async()=>principal,
 createAssessCase:adapter.createAssessCase,createExecuteAction:adapter.createExecuteAction};
const f56={allowedOrigins:[origin],authenticate:async()=>principal,
 createMetric:monitoring.createMetric,recordObservation:monitoring.recordObservation,proposeOptimization:monitoring.proposeOptimization};
test("NextDrop HTTP F3→F4→F5→F6 persists through real PostgreSQL with simulated Auth0/F1",async()=>{
 const c=await handleEvolveF3F4Post(httpRequest("assess.create",{id:"nextdrop-http-case",title:"NextDrop SLA 86 vs 95",evidenceRefs:["evolve-observation-source"]}),f34);
 assert.equal(c.status,201);
 const denied=await handleEvolveF3F4Post(httpRequest("execute.create",{id:"nextdrop-http-early",caseId:"nextdrop-http-case",description:"Early action",ownerId:principal.actorId}),f34);
 assert.equal(denied.status,403);
 const missing=await admin.query("SELECT count(*)::int AS n FROM evolve_actions WHERE id='nextdrop-http-early'");
 assert.equal(missing.rows[0].n,0);
 // Fixture-only setup. The Next.js HTTP suite exercises the actual review route.
 await admin.query("UPDATE evolve_cases SET status='approved' WHERE id='nextdrop-http-case'");
 const a=await handleEvolveF3F4Post(httpRequest("execute.create",{id:"nextdrop-http-action",caseId:"nextdrop-http-case",description:"Optimize receiving",ownerId:principal.actorId}),f34);
 assert.equal(a.status,201);
 const m=await handleMonitorOptimizePost(httpRequest("monitor.metric.create",{id:"nextdrop-http-sla",caseId:"nextdrop-http-case",name:"SLA",unit:"%",baseline:86,target:95,direction:"increase"}),f56);
 assert.equal(m.status,201);
 const o=await handleMonitorOptimizePost(httpRequest("monitor.observation.record",{id:"nextdrop-http-obs",metricId:"nextdrop-http-sla",value:90,sourceRef:"evolve-observation-source",measuredAt:"2026-11-09T12:00:00Z"}),f56);
 assert.equal(o.status,201);
 const p=await handleMonitorOptimizePost(httpRequest("optimize.proposal.create",{id:"nextdrop-http-opt",caseId:"nextdrop-http-case",observationId:"nextdrop-http-obs",rationale:"SLA 90 below 95 target"}),f56);
 assert.equal(p.status,201);
 assert.equal((await p.json()).requiresHumanApproval,true);
 assert.equal((await admin.query("SELECT decision FROM evolve_optimizations WHERE id='nextdrop-http-opt'")).rows[0].decision,"proposed");
 const events=await admin.query("SELECT event_type FROM evolve_audit WHERE entity_id=ANY($1::text[]) ORDER BY id",[["nextdrop-http-case","nextdrop-http-action","nextdrop-http-sla","nextdrop-http-obs","nextdrop-http-opt"]]);
 assert.deepEqual(events.rows.map(x=>x.event_type),["assess.case.created","execute.action.created","monitor.metric.created","monitor.observation.recorded","optimize.proposal.created"]);
});
test("NextDrop HTTP rejects CSRF, absent Auth0, F1 denial, forged tenant and unregistered evidence",async()=>{
 const draft={id:"nextdrop-http-security",title:"No persistence"};
 const forbidden=await handleEvolveF3F4Post(httpRequest("assess.create",draft,{origin:"https://evil.invalid"}),f34);
 assert.equal(forbidden.status,403);
 const crossSite=await handleEvolveF3F4Post(httpRequest("assess.create",draft,{site:"cross-site"}),f34);
 assert.equal(crossSite.status,403);
 const anonymous=await handleEvolveF3F4Post(httpRequest("assess.create",draft),{...f34,authenticate:async()=>null});
 assert.equal(anonymous.status,401);
 const forged=await handleEvolveF3F4Post(httpRequest("assess.create",{...draft,tenantId:"f1-tenant-b"}),f34);
 assert.equal(forged.status,403);
 const deniedActor=await handleEvolveF3F4Post(httpRequest("assess.create",draft),{...f34,authenticate:async()=>({...principal,actorId:"f1-reviewer-other"})});
 assert.equal(deniedActor.status,403);
 const badEvidence=await handleMonitorOptimizePost(httpRequest("monitor.observation.record",{id:"nextdrop-http-invalid-obs",metricId:"nextdrop-http-sla",value:91,sourceRef:"unknown-source",measuredAt:"2026-11-09T12:00:00Z"}),f56);
 assert.equal(badEvidence.status,403);
 const forgedDecision=await handleMonitorOptimizePost(httpRequest("optimize.proposal.create",{id:"nextdrop-http-forged",caseId:"nextdrop-http-case",rationale:"Forbidden",decision:"approved"}),f56);
 assert.equal(forgedDecision.status,403);
 const absent=await admin.query("SELECT count(*)::int AS n FROM evolve_cases WHERE id='nextdrop-http-security'");
 assert.equal(absent.rows[0].n,0);
 const noObs=await admin.query("SELECT count(*)::int AS n FROM evolve_observations WHERE id='nextdrop-http-invalid-obs'");
 assert.equal(noObs.rows[0].n,0);
});


const {createEvolveHumanReviewPostgres}=load("evolve-human-review-postgres");
const {handleEvolveHumanReviewPost}=load("evolve-human-review-http");
const review=createEvolveHumanReviewPostgres(runtime);
const reviewDeps={allowedOrigins:[origin],authenticate:async()=>principal,decide:review};
function reviewRequest(input,headers={}){
 return new Request(origin+"/api/evolve/human-review?objectiveId=f1-obj-a",{
 method:"POST",headers:{"origin":origin,"content-type":"application/json","sec-fetch-site":"same-origin",...headers},body:JSON.stringify(input)});
}
test("NextDrop human F3/F6 decisions persist, audit, reject stale versions and isolate F1",async()=>{
 await adapter.createAssessCase(principal,{id:"nextdrop-review-case",title:"NextDrop decision",evidenceRefs:["evolve-observation-source"]});
 const input={phase:"assess",entityId:"nextdrop-review-case",decision:"approve",expectedVersion:1,rationale:"Evidence supports execution",evidenceRefs:["evolve-observation-source"]};
 const approved=await handleEvolveHumanReviewPost(reviewRequest(input),reviewDeps);
 assert.equal(approved.status,200);assert.deepEqual(await approved.json(),{status:"approved",version:2});
 assert.equal((await handleEvolveHumanReviewPost(reviewRequest(input),reviewDeps)).status,409);
 assert.equal(await adapter.createExecuteAction(principal,{id:"nextdrop-review-action",caseId:"nextdrop-review-case",description:"Fix routing",ownerId:principal.actorId}),"nextdrop-review-action");
 await monitoring.createMetric(principal,{id:"review-delay",caseId:"nextdrop-review-case",name:"Espera",unit:"min",baseline:null,target:7.5,direction:"decrease"});
 await monitoring.recordObservation(principal,{id:"review-reading",metricId:"review-delay",value:7.25,sourceRef:"evolve-observation-source",measuredAt:"2026-11-09T12:00:00Z"});
 await monitoring.proposeOptimization(principal,{id:"nextdrop-review-opt",caseId:"nextdrop-review-case",observationId:"review-reading",rationale:"Preservar a redução de espera"});
 const trace=await monitoring.traceOptimization(principal,"nextdrop-review-opt");
 assert.equal(trace.targetMet,true);
 assert.equal(trace.delta,"-0.25");
 assert.equal(trace.baseline,null);
 assert.equal(trace.direction,"decrease");
 await assert.rejects(monitoring.traceOptimization({...principal,tenantId:"f1-tenant-b",actorId:"f1-reviewer-b"},"nextdrop-review-opt"));
 await assert.rejects(monitoring.proposeOptimization(principal,{id:"cross-case",caseId:"evolve-approved-a",observationId:"review-reading",rationale:"Outro processo"}));
 await assert.rejects(monitoring.proposeOptimization(principal,{id:"missing",caseId:"nextdrop-review-case",rationale:"Sem medição"}));
 await assert.rejects(monitoring.traceOptimization(principal,"evolve-opt-a"));
 const opt={phase:"optimize",entityId:"nextdrop-review-opt",decision:"request_evidence",expectedVersion:1,rationale:"Need a second observation",evidenceRefs:["evolve-observation-source"]};
 assert.equal((await handleEvolveHumanReviewPost(reviewRequest({...opt,decision:"approve",evidenceRefs:["f1-ev-1"]}),reviewDeps)).status,409);
 assert.equal((await handleEvolveHumanReviewPost(reviewRequest(opt),reviewDeps)).status,200);
 assert.equal((await handleEvolveHumanReviewPost(reviewRequest({...opt,expectedVersion:2,decision:"approve"}),reviewDeps)).status,200);
 assert.equal((await admin.query("SELECT decision,version FROM evolve_optimizations WHERE id='nextdrop-review-opt'")).rows[0].decision,"approved");
 const audit=await admin.query("SELECT event_type FROM evolve_audit WHERE entity_id=ANY($1::text[]) AND event_type LIKE '%approve' OR entity_id='nextdrop-review-opt' AND event_type LIKE '%request_evidence' ORDER BY id",[["nextdrop-review-case","nextdrop-review-opt"]]);
 assert.deepEqual(audit.rows.map(x=>x.event_type),["assess.approve","optimize.request_evidence","optimize.approve"]);
 const denied=await handleEvolveHumanReviewPost(reviewRequest({...input,entityId:"evolve-draft-a",decision:"reject"}),{...reviewDeps,authenticate:async()=>({...principal,actorId:"f1-reviewer-other"})});
 assert.equal(denied.status,409);
 const badEvidence=await handleEvolveHumanReviewPost(reviewRequest({...input,entityId:"evolve-draft-a",decision:"reject",evidenceRefs:["unknown"]}),reviewDeps);
 assert.equal(badEvidence.status,409);
});
test("human review HTTP enforces CSRF, Auth0 and forbids client identity",async()=>{
 const input={phase:"assess",entityId:"evolve-draft-a",decision:"approve",expectedVersion:1,rationale:"Reviewed",evidenceRefs:[]};
 assert.equal((await handleEvolveHumanReviewPost(reviewRequest(input,{origin:"https://evil.invalid"}),reviewDeps)).status,403);
 assert.equal((await handleEvolveHumanReviewPost(reviewRequest(input,{"sec-fetch-site":"cross-site"}),reviewDeps)).status,403);
 assert.equal((await handleEvolveHumanReviewPost(reviewRequest(input),{...reviewDeps,authenticate:async()=>null})).status,401);
 assert.equal((await handleEvolveHumanReviewPost(reviewRequest({...input,tenantId:"f1-tenant-b"}),reviewDeps)).status,403);
});
