import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
const base=process.env.EVOLVE_HTTP_TEST_BASE||"http://127.0.0.1:3217";
const origin="https://evolve.test.invalid";
const admin=new pg.Pool({connectionString:process.env.PG_ADMIN_URL});
test.after(async()=>admin.end());
async function post(path,body,headers={}){
 const response=await fetch(base+"/api/evolve/"+path+"?objectiveId=f1-obj-a",{
  method:"POST",signal:AbortSignal.timeout(15000),headers:{"origin":origin,"sec-fetch-site":"same-origin","content-type":"application/json",...headers},
  body:JSON.stringify(body)});
 return {status:response.status,body:await response.json()};
}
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
 assert.equal((await post("monitor-optimize",{operation:"optimize.proposal.create",id:optId,caseId,rationale:"SLA below 95% target"})).status,201);
 const proposal={phase:"optimize",entityId:optId,decision:"request_evidence",expectedVersion:1,rationale:"Require additional evidence",evidenceRefs:["evolve-observation-source"]};
 assert.deepEqual(await post("human-review",proposal),{status:200,body:{status:"needs_evidence",version:2}});
 assert.deepEqual(await post("human-review",{...proposal,decision:"approve",expectedVersion:2}),{status:200,body:{status:"approved",version:3}});
 assert.equal((await post("human-review",{...proposal,decision:"approve",expectedVersion:2})).status,409);
 // The approved OPTIMIZE decision authorizes a new ASSESS iteration.
 // This verifies the actual HTTP loop; structural lineage is checked separately.
 const reassessId="nextdrop-next-http-reassess";
 const optimized=await admin.query("SELECT decision,version,case_id FROM evolve_optimizations WHERE id=$1",[optId]);
 assert.deepEqual(optimized.rows[0],{decision:"approved",version:3,case_id:caseId});
 assert.equal((await post("lifecycle",{operation:"assess.create",id:reassessId,
  title:"NextDrop ASSESS iteration after approved optimization "+optId,
  evidenceRefs:["evolve-observation-source"]})).status,201);
 const nextCase=await admin.query("SELECT status,phase,version,title FROM evolve_cases WHERE id=$1",[reassessId]);
 assert.deepEqual(nextCase.rows[0],{status:"draft",phase:"assess",version:1,
  title:"NextDrop ASSESS iteration after approved optimization "+optId});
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
