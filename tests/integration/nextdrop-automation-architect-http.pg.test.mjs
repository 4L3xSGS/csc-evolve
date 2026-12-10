import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import {writeFileSync} from "node:fs";
import * as xls from "xlsx";

const pgAdmin=new pg.Pool({connectionString:process.env.PG_ADMIN_URL});
const host=process.env.EVOLVE_HTTP_TEST_BASE;
const origin=process.env.ASSESS_REVIEW_ALLOWED_ORIGIN;
const scope="nextdrop-process-designer-demo";
const req=async(method,input,objective=scope,id)=>{
 const query=new URLSearchParams({objectiveId:objective});
 if(id)query.set("proposalId",id);
 const r=await fetch(host+"/api/evolve/agent-decision?"+query,{method,signal:AbortSignal.timeout(75000),
  headers:{origin,"content-type":"application/json"},body:input?JSON.stringify(input):undefined});
 return {status:r.status,result:await r.json()};
};
const download=(id,objective=scope,headers={})=>{
 const query=new URLSearchParams({objectiveId:objective,proposalId:id,format:"improvement-xls"});
 return fetch(host+"/api/evolve/agent-decision?"+query,{headers});
};
test.after(()=>pgAdmin.end());
test("real NextDrop agents: design → quality review → human approval → automation architecture",async()=>{
 const design=await req("POST",{pilot:"nextdrop-process-designer"});
 assert.equal(design.status,200,JSON.stringify(design.result));
 const id=design.result.proposalId;
 const payload={pilot:"nextdrop-quality-reviewer",proposalId:id,expectedVersion:1};
 const planReq={pilot:"nextdrop-automation-architect",proposalId:id,expectedVersion:2};
 assert.equal((await req("POST",{...planReq,expectedVersion:1})).status,409);
 assert.equal((await req("POST",{...planReq,role:"forjado"})).status,400);
 assert.equal((await req("POST",planReq,"f1-obj-a")).status,400);
 assert.equal((await req("POST",{...payload,design:"client override"})).status,400);
 assert.equal((await req("POST",payload,"f1-obj-a")).status,400);
 assert.equal((await req("POST",{...payload,expectedVersion:2})).status,409);
 await pgAdmin.query("UPDATE f1_assess_objective_evidence SET active=false WHERE objective_id=$1 AND evidence_ref='nextdrop-demo-sla'",[scope]);
 try{assert.equal((await req("POST",payload)).status,403);}
 finally{await pgAdmin.query("UPDATE f1_assess_objective_evidence SET active=true WHERE objective_id=$1 AND evidence_ref='nextdrop-demo-sla'",[scope]);}
 const quality=await req("POST",payload);
 assert.equal(quality.status,200,JSON.stringify(quality.result));
 const report=quality.result.quality;
 assert.equal(report.agent,"quality-reviewer");
 assert.equal(report.reviewedVersion,1);
 assert.equal(quality.result.version,1);
 assert.equal(quality.result.status,"awaiting_human_review");
 assert.equal(report.executionAuthorized,false);
 assert.equal(report.humanDecisionRequired,true);
 assert.deepEqual(quality.result.design,design.result.design);
 assert.equal(report.steps.length,design.result.design.steps.length);
 assert.ok(report.steps.every((s,i)=>s.primarySource===null||
   design.result.design.steps[i].sources.some(ref=>ref.ref===s.primarySource.ref)));
 assert.equal((await req("POST",payload)).status,409);
 const review=await req("PATCH",{proposalId:id,decision:"approve",expectedVersion:1,rationale:"Revisão humana do ensaio NextDrop."});
 assert.equal(review.status,200);
 assert.equal(review.result.status,"approved");
 assert.equal(review.result.executionAuthorized,false);
 assert.equal((await req("POST",payload)).status,409);
 await pgAdmin.query("UPDATE f1_assess_objective_evidence SET active=false WHERE objective_id=$1 AND evidence_ref='nextdrop-demo-sla'",[scope]);
 try{assert.equal((await req("POST",planReq)).status,403);}
 finally{await pgAdmin.query("UPDATE f1_assess_objective_evidence SET active=true WHERE objective_id=$1 AND evidence_ref='nextdrop-demo-sla'",[scope]);}
 assert.equal((await download(id)).status,409);
 const planned=await req("POST",planReq);
 assert.equal(planned.status,200,JSON.stringify(planned.result));
 assert.equal(planned.result.status,"approved");
 const plan=planned.result.architecture;
 assert.equal(plan.status,"draft_for_human_review");
 assert.equal(plan.approvedVersion,2);
 assert.equal(plan.qualityVersion,1);
 assert.equal(plan.executionAuthorized,false);
 assert.deepEqual(plan.steps.map(s=>s.action),design.result.design.steps.map(s=>s.action));
 assert.ok(["manual","adiar"].includes(plan.steps[0].choice));
 assert.ok(plan.steps.every((s,i)=>s.evidenceRef===(report.steps[i].primarySource?.ref??null)&&s.fallback&&s.verification));
 assert.equal((await req("POST",{...planReq,expectedVersion:1})).status,409);
 assert.equal((await req("POST",planReq)).status,409);
 const reopened=await req("GET",undefined,scope,id);
 assert.deepEqual(reopened.result.architecture,plan);
 assert.deepEqual(reopened.result.quality,report);
 assert.equal(reopened.result.version,2);
 const workbook=await download(id);
 assert.equal(workbook.status,200);
 assert.equal(workbook.headers.get("content-type"),"application/vnd.ms-excel");
 assert.match(workbook.headers.get("content-disposition"),/EVOLVE-Plano-de-Melhorias\.xls/);
 assert.match(workbook.headers.get("cache-control"),/no-store/);
 assert.equal((await download(id,"f1-obj-a")).status,400);
 assert.equal((await download(id,scope,{"sec-fetch-site":"cross-site"})).status,403);
 const bytes=await workbook.arrayBuffer();
 const book=xls.read(bytes,{type:"array"});
 assert.equal(book.Sheets["Leitura e rastreabilidade"].B3.v,id);
 const rows=xls.utils.sheet_to_json(book.Sheets["Plano de melhorias"]);
 assert.ok(rows.length>=plan.steps.length);
 assert.ok(rows.every(row=>row["Dor tratada"]&&row["Frente principal"]));
 await pgAdmin.query("UPDATE f1_assess_objective_evidence SET active=false WHERE objective_id=$1 AND evidence_ref='nextdrop-demo-sla'",[scope]);
 try{assert.equal((await download(id)).status,403);}
 finally{await pgAdmin.query("UPDATE f1_assess_objective_evidence SET active=true WHERE objective_id=$1 AND evidence_ref='nextdrop-demo-sla'",[scope]);}
 const audit=(await pgAdmin.query("SELECT event_type,payload FROM evolve_audit WHERE entity_id=$1 ORDER BY id",[id])).rows;
 assert.deepEqual(audit.map(a=>a.event_type),["agents.decision.proposed","agents.quality.reviewed","agents.decision.reviewed","agents.automation.architecture_drafted"]);
 assert.ok(audit.every(a=>a.payload.executionAuthorized===false));
 const saved=(await pgAdmin.query("SELECT count(*)::int AS n FROM evolve_agent_automation_architectures WHERE proposal_id=$1",[id])).rows[0];
 assert.equal(saved.n,1);
 const runtime=new pg.Pool({connectionString:process.env.PG_RUNTIME_URL});
 const client=await runtime.connect();
 try {
   await client.query("BEGIN");
   await client.query("SELECT set_config('app.tenant_id','f1-tenant-b',true),set_config('app.objective_id',$1,true)",[scope]);
   assert.equal((await client.query("SELECT 1 FROM evolve_agent_automation_architectures WHERE proposal_id=$1",[id])).rowCount,0);
   await assert.rejects(client.query("DELETE FROM evolve_agent_automation_architectures WHERE proposal_id=$1",[id]),{code:"42501"});
 } finally {await client.query("ROLLBACK");client.release();await runtime.end();}
 if(process.env.EVOLVE_AA_EVIDENCE_FILE)
   writeFileSync(process.env.EVOLVE_AA_EVIDENCE_FILE,JSON.stringify(reopened.result,null,2)+"\n");
});
