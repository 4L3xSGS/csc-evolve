import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import {writeFileSync} from "node:fs";

const base=process.env.EVOLVE_HTTP_TEST_BASE ?? "http://127.0.0.1:3217";
const objective="nextdrop-process-designer-demo";
const body={pilot:"nextdrop-process-designer"};
const db=new pg.Pool({connectionString:process.env.PG_ADMIN_URL});
test.after(()=>db.end());
const api=async(method,data,scope=objective,id)=>{
 const qs=new URLSearchParams({objectiveId:scope});
 if(id) qs.set("proposalId",id);
 const res=await fetch(base+"/api/evolve/agent-decision?"+qs,{
   method,headers:{origin:process.env.ASSESS_REVIEW_ALLOWED_ORIGIN??"https://evolve.test.invalid","content-type":"application/json"},
   body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(75000)});
 return [res.status,await res.json()];
};

test("invalid scope and user-authored evidence are denied; revoked fixture evidence cannot reach model",async()=>{
 const prior=(await db.query("SELECT count(*)::int AS n FROM evolve_agent_proposals")).rows[0].n;
 assert.equal((await api("POST",body,"f1-obj-a"))[0],400);
 assert.equal((await api("POST",{...body,objective:"Não deve sair do servidor"}))[0],400);
 await db.query("UPDATE f1_assess_objective_evidence SET active=false WHERE objective_id=$1 AND evidence_ref='nextdrop-demo-sla'",[objective]);
 try {assert.equal((await api("POST",body))[0],403);}
 finally {await db.query("UPDATE f1_assess_objective_evidence SET active=true WHERE objective_id=$1 AND evidence_ref='nextdrop-demo-sla'",[objective]);}
 assert.equal((await db.query("SELECT count(*)::int AS n FROM evolve_agent_proposals")).rows[0].n,prior);
});

test("local model or opt-in unavailable: no placeholder and no persistence",{
 skip: process.env.EVOLVE_PD_TEST_MODE==="real" },async()=>{
 const prior=(await db.query("SELECT count(*)::int AS n FROM evolve_agent_proposals")).rows[0].n;
 assert.equal((await api("POST",body))[0],503);
 assert.equal((await db.query("SELECT count(*)::int AS n FROM evolve_agent_proposals")).rows[0].n,prior);
});
test("real local inference → cited design → human approval → reload and audit in PostgreSQL",{
 skip: process.env.EVOLVE_PD_TEST_MODE!=="real"
},async()=>{
 const [status,result]=await api("POST",body);
 assert.equal(status,200,JSON.stringify(result));
 assert.equal(result.plan.phase,"execute");
 assert.deepEqual(result.selectedAgents,["process-designer"]);
 assert.equal(result.status,"awaiting_human_review");
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.design.model,process.env.EVOLVE_PROCESS_DESIGNER_MODEL);
 assert.equal(result.design.caseLabel,"NextDrop (fictício)");
 assert.ok(result.design.steps.length>=2);
 const known=new Set(result.evidenceRefs);
 assert.ok(result.design.steps.every(step=>step.sources.length&&step.sources.every(source=>known.has(source.ref))));
 const id=result.proposalId;
 const rev={proposalId:id,decision:"approve",expectedVersion:1,rationale:"Teste local: referências e proposta conferidas."};
 const [reviewStatus,review]=await api("PATCH",rev);
 assert.equal(reviewStatus,200);
 assert.equal(review.status,"approved");
 assert.equal(review.executionAuthorized,false);
 assert.equal((await api("PATCH",rev))[0],409);
 assert.equal((await api("GET",undefined,"f1-obj-a",id))[0],404);
 const [readStatus,read]=await api("GET",undefined,objective,id);
 assert.equal(readStatus,200);
 assert.deepEqual(read.design,result.design);
 const audit=(await db.query("SELECT actor_id,event_type,payload FROM evolve_audit WHERE entity_id=$1 ORDER BY id",[id])).rows;
 assert.deepEqual(audit.map(a=>a.event_type),["agents.decision.proposed","agents.decision.reviewed"]);
 assert.equal(audit[0].payload.design.model,result.design.model);
 assert.ok(audit.every(a=>a.actor_id==="f1-reviewer-a"&&a.payload.executionAuthorized===false));
 if(process.env.EVOLVE_PD_EVIDENCE_FILE) writeFileSync(process.env.EVOLVE_PD_EVIDENCE_FILE,JSON.stringify(read,null,2)+"\n");
});
