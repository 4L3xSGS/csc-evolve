import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
const base=process.env.EVOLVE_HTTP_TEST_BASE||"http://127.0.0.1:3217";
const origin="https://evolve.test.invalid";
const admin=new pg.Pool({connectionString:process.env.PG_ADMIN_URL});
test.after(async()=>admin.end());
async function request(method,path,body,headers={},extra={}){
 const query=new URLSearchParams({objectiveId:"f1-obj-a",...extra});
 const response=await fetch(base+"/api/evolve/"+path+"?"+query,{
  method,signal:AbortSignal.timeout(15000),headers:{"origin":origin,"sec-fetch-site":"same-origin","content-type":"application/json",...headers},
  body:body===undefined?undefined:JSON.stringify(body)});
 return {status:response.status,body:await response.json()};
}
const post=(path,body,headers)=>request("POST",path,body,headers);

test("real Next.js HTTP: NextDrop F3/F6 human review, F1 and audit in PG16",async()=>{
 const caseId="nextdrop-next-http-case",actionId="nextdrop-next-http-action";
 const metricId="nextdrop-next-http-metric",observationId="nextdrop-next-http-observation";
 const optId="nextdrop-next-http-opt";
 assert.equal((await post("lifecycle",{operation:"assess.create",id:caseId,title:"NextDrop HTTP diagnostic",evidenceRefs:["evolve-observation-source"]})).status,201);
 assert.equal((await post("lifecycle",{operation:"execute.create",id:"nextdrop-next-http-premature",caseId,description:"Premature",ownerId:"f1-reviewer-a"})).status,403);
 const approval={phase:"assess",entityId:caseId,decision:"approve",expectedVersion:1,rationale:"Evidence reviewed",evidenceRefs:["evolve-observation-source"]};
 assert.deepEqual(await post("human-review",approval),{status:200,body:{status:"approved",version:2}});
 assert.equal((await post("human-review",approval)).status,409,"CAS rejects replay");
 assert.equal((await post("lifecycle",{operation:"execute.create",id:actionId,caseId,description:"Improve routing",ownerId:"f1-reviewer-a"})).status,201);
 assert.equal((await post("monitor-optimize",{operation:"monitor.metric.create",id:metricId,caseId,name:"SLA",unit:"percent",baseline:86,target:95,direction:"increase"})).status,201);
 assert.equal((await post("monitor-optimize",{operation:"monitor.observation.record",id:observationId,metricId,value:90,sourceRef:"evolve-observation-source",measuredAt:"2026-11-09T12:00:00Z"})).status,201);
 assert.equal((await post("monitor-optimize",{operation:"optimize.proposal.create",id:optId,caseId,observationId,rationale:"SLA below 95% target"})).status,201);
 const proposal={phase:"optimize",entityId:optId,decision:"request_evidence",expectedVersion:1,rationale:"Require additional evidence",evidenceRefs:["evolve-observation-source"]};
 const trace=()=>post("monitor-optimize",{operation:"optimize.trace",id:optId});
 const reassessId="nextdrop-next-http-reassess";
 const restart={operation:"assess.create",id:reassessId,sourceOptimizationId:optId,title:"Novo diagnóstico"};
 assert.equal((await post("lifecycle",restart)).status,403);
 const pending=await trace();
 assert.equal(pending.status,200);
 assert.deepEqual(pending.body.trace,{id:optId,caseId,rationale:"SLA below 95% target",decision:"proposed",version:1,
  metricId,observationId,name:"SLA",unit:"percent",baseline:"86",target:"95",direction:"increase",value:"90",
  delta:"-5",targetMet:false,sourceRef:"evolve-observation-source",measuredAt:"2026-11-09T12:00:00.000Z",nextCases:[]});
 assert.deepEqual(await post("human-review",proposal),{status:200,body:{status:"needs_evidence",version:2}});
 assert.deepEqual(await post("human-review",{...proposal,decision:"approve",expectedVersion:2}),{status:200,body:{status:"approved",version:3}});
 assert.equal((await post("human-review",{...proposal,decision:"approve",expectedVersion:2})).status,409);
 // The reference is validated server-side. A title is never parsed as a link.
 const toggle=active=>admin.query("UPDATE f1_assess_objective_evidence SET active=$1 WHERE tenant_id='f1-tenant-a' AND objective_id='f1-obj-a' AND evidence_ref='evolve-observation-source'",[active]);
 await toggle(false);
 try {
  assert.equal((await trace()).status,403);
  assert.equal((await post("lifecycle",restart)).status,403);
  assert.equal((await admin.query("SELECT 1 FROM evolve_cases WHERE id=$1",[reassessId])).rowCount,0);
 } finally {await toggle(true);}
 assert.equal((await post("lifecycle",restart)).status,201);
 const nextCase=await admin.query("SELECT status,phase,version,title,source_optimization_id FROM evolve_cases WHERE id=$1",[reassessId]);
 assert.deepEqual(nextCase.rows[0],{status:"draft",phase:"assess",version:1,title:"Novo diagnóstico",source_optimization_id:optId});
 assert.deepEqual((await admin.query("SELECT source_ref FROM evolve_evidence WHERE case_id=$1",[reassessId])).rows,
  [{source_ref:"evolve-observation-source"}]);
 const current=(await trace()).body.trace;
 assert.equal(current.decision,"approved");
 assert.equal(current.version,3);
 assert.deepEqual(current.nextCases,[reassessId]);
 const event=await admin.query("SELECT payload FROM evolve_audit WHERE entity_id=$1 AND event_type='optimize.proposal.created'",[optId]);
 assert.deepEqual(event.rows[0].payload,{caseId,metricId,observationId,value:90,target:95,delta:-5,targetMet:false,direction:"increase"});
 const source=await admin.query("SELECT payload FROM evolve_audit WHERE entity_id=$1 AND event_type='assess.case.created'",[reassessId]);
 assert.equal(source.rows[0].payload.sourceOptimizationId,optId);
 const nextReview={phase:"assess",entityId:reassessId,decision:"request_evidence",expectedVersion:1,
  rationale:"Review next iteration baseline",evidenceRefs:["evolve-observation-source"]};
 assert.deepEqual(await post("human-review",nextReview),{status:200,body:{status:"draft",version:2}});
 assert.equal((await post("human-review",nextReview)).status,409);
 assert.equal((await post("human-review",{...approval,entityId:"evolve-draft-a",decision:"reject",evidenceRefs:["unknown"]})).status,409);
 assert.equal((await post("human-review",{...approval,tenantId:"f1-tenant-b"})).status,403);
 assert.equal((await post("human-review",approval,{"origin":"https://evil.invalid"})).status,403);
 assert.equal((await post("human-review",approval,{"sec-fetch-site":"cross-site"})).status,403);
 assert.equal((await post("human-review",approval,{"content-type":"text/plain"})).status,415);
 assert.equal((await post("human-review",{...approval,entityId:"evolve-draft-a",expectedVersion:999})).status,409,"version conflict does not mutate fixture");
 assert.equal((await post("human-review",approval,{"origin":origin})).status,409);
 const audit=await admin.query("SELECT entity_id,event_type FROM evolve_audit WHERE entity_id=ANY($1::text[]) ORDER BY id",[[caseId,actionId,metricId,observationId,optId,reassessId]]);
 assert.deepEqual(audit.rows.map(x=>x.event_type),["assess.case.created","assess.approve","execute.action.created","monitor.metric.created","monitor.observation.recorded","optimize.proposal.created","optimize.request_evidence","optimize.approve","assess.case.created","assess.request_evidence"]);
 const row=await admin.query("SELECT status,version FROM evolve_cases WHERE id=$1",[caseId]);
 assert.deepEqual(row.rows[0],{status:"approved",version:2});
});

test("real Next.js HTTP: governed NextDrop agent proposal uses Auth0 F1 verified evidence and PostgreSQL audit",async()=>{
 const payload={objective:"Investigate NextDrop SLA gap 86 to 95",phase:"execute",
  evidenceRefs:["evolve-observation-source"],method:{goal:"causal",complexity:"low"}};
 const before=await admin.query("SELECT count(*)::int AS n FROM evolve_audit WHERE event_type='agents.decision.proposed' AND objective_id='f1-obj-a'");
 const proposed=await post("agent-decision",payload);
 assert.equal(proposed.status,200,JSON.stringify(proposed.body));
 assert.equal(proposed.body.status,"awaiting_human_review");
 assert.deepEqual(proposed.body.methods.selectedMethods,["five-whys"]);
 assert.deepEqual(proposed.body.selectedAgents,["process-designer"]);
 assert.equal(proposed.body.executionAuthorized,false);
 assert.equal(proposed.body.requiresHumanApproval,true);
 assert.equal(proposed.body.governance.auditRequired,true);
 assert.match(proposed.body.proposalId,/^[0-9a-f-]{36}$/);
 assert.equal(proposed.body.version,1);
 assert.equal(proposed.body.tenantId,undefined);
 const get = (id,other={}) => request("GET","agent-decision",undefined,{}, {proposalId:id,...other});
 assert.deepEqual(await get(proposed.body.proposalId),proposed);
 assert.equal((await get(proposed.body.proposalId,{objectiveId:"not-assigned"})).status,403);
 const review={proposalId:proposed.body.proposalId,expectedVersion:1,decision:"approve",rationale:"Aprovação metodológica da proposta"};
 assert.equal((await request("PATCH","agent-decision",{...review,executionAuthorized:true})).status,403);
 const competing=await Promise.all([1,2].map(()=>request("PATCH","agent-decision",review)));
 assert.deepEqual(competing.map(x=>x.status).sort(),[200,409]);
 const approved=competing.find(x=>x.status===200);
 assert.deepEqual(approved.body,{proposalId:review.proposalId,status:"approved",version:2,executionAuthorized:false});
 assert.equal((await get(proposed.body.proposalId)).body.status,"approved");
 const trail=await admin.query("SELECT actor_id,event_type,payload FROM evolve_audit WHERE entity_id=$1 ORDER BY id",[review.proposalId]);
 assert.deepEqual(trail.rows.map(x=>x.event_type),["agents.decision.proposed","agents.decision.reviewed"]);
 assert.ok(trail.rows.every(x=>x.actor_id==="f1-reviewer-a"&&x.payload.executionAuthorized===false));

 assert.ok(proposed.body.rejectedAlternatives.length>0);
 const after=await admin.query("SELECT count(*)::int AS n FROM evolve_audit WHERE event_type='agents.decision.proposed' AND objective_id='f1-obj-a'");
 assert.equal(after.rows[0].n,before.rows[0].n+1);
 assert.equal((await post("agent-decision",{...payload,evidenceRefs:["unknown"]})).status,403);
 assert.equal((await post("agent-decision",{...payload,tenantId:"f1-tenant-b"})).status,403);
 assert.equal((await post("agent-decision",{...payload,method:{goal:"prioritize"}})).status,422);
 assert.equal((await post("agent-decision",payload,{"origin":"https://evil.invalid"})).status,403);
 const assess=await post("agent-decision",{...payload,phase:"assess"});
 assert.equal(assess.status,200);assert.deepEqual(assess.body.selectedAgents,[]);
 const monitor=await post("agent-decision",{...payload,phase:"monitor"});
 assert.equal(monitor.status,200);assert.deepEqual(monitor.body.selectedAgents,[]);
});


test("A3 PostgreSQL review checks current evidence and rolls back when audit cannot be stored",async()=>{
 const payload={objective:"Validate the NextDrop proposal",phase:"optimize",
  evidenceRefs:["f1-ev-1"],method:{goal:"causal",complexity:"low"}};
 const proposed=await post("agent-decision",payload);
 assert.equal(proposed.status,200,JSON.stringify(proposed.body));
 const input={proposalId:proposed.body.proposalId,expectedVersion:1,decision:"approve",rationale:"Evidência validada"};
 const review=body=>request("PATCH","agent-decision",body);
 await admin.query("UPDATE f1_assess_objective_evidence SET active=false WHERE tenant_id='f1-tenant-a' AND objective_id='f1-obj-a' AND evidence_ref='f1-ev-1'");
 try { assert.equal((await review(input)).status,403); }
 finally { await admin.query("UPDATE f1_assess_objective_evidence SET active=true WHERE tenant_id='f1-tenant-a' AND objective_id='f1-obj-a' AND evidence_ref='f1-ev-1'"); }
 await admin.query("REVOKE INSERT ON evolve_audit FROM evolve_review_runtime");
 try {
  assert.equal((await review(input)).status,503);
  assert.equal((await post("agent-decision",payload)).status,503);
 } finally { await admin.query("GRANT INSERT ON evolve_audit TO evolve_review_runtime"); }
 const rows=await admin.query("SELECT status,version FROM evolve_agent_proposals WHERE id=$1",[input.proposalId]);
 assert.deepEqual(rows.rows,[{status:"awaiting_human_review",version:1}]);
 const accepted=await review({...input,decision:"request_evidence",rationale:"Recolher evidência mais recente"});
 assert.deepEqual(accepted.body,{proposalId:input.proposalId,status:"needs_evidence",version:2,executionAuthorized:false});
 const repeated=await review({...input,expectedVersion:2});
 assert.equal(repeated.status,409);
});
