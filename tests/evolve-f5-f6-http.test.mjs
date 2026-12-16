import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
const src=readFileSync(new URL("../src/lib/evolve-f5-f6-http.ts",import.meta.url),"utf8");
const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const mod={exports:{}};new Function("require","module","exports",js)(()=>({}),mod,mod.exports);
const {handleMonitorOptimizePost}=mod.exports;
const principal={tenantId:"t1",objectiveId:"o1",actorId:"a1",auth0Subject:"auth0|a1"};
const origin="https://evolve.example";
let writes=0;
const deps={allowedOrigins:[origin],authenticate:async()=>principal,
 createMetric:async()=>{writes++;return "m1";},recordObservation:async()=>{writes++;return "v1";},
 proposeOptimization:async()=>{writes++;return "p1";}};
const req=(body,headers={})=>new Request(origin+"/api/evolve/monitor-optimize",{method:"POST",
 headers:{"origin":origin,"content-type":"application/json",...headers},body:JSON.stringify(body)});
test("F5 creates metric with server-authenticated principal",async()=>{
 const r=await handleMonitorOptimizePost(req({operation:"monitor.metric.create",id:"m1",caseId:"c1",name:"SLA",unit:"%",baseline:86,target:95,direction:"increase"}),deps);
 assert.equal(r.status,201);
});
test("F6 creates proposal requiring human review, never auto-approves",async()=>{
 const r=await handleMonitorOptimizePost(req({operation:"optimize.proposal.create",id:"p1",caseId:"c1",observationId:"v1",rationale:"Below target"}),deps);
 assert.equal(r.status,201);assert.deepEqual(await r.json(),{id:"p1",status:"proposed",requiresHumanApproval:true});
});
test("F5/F6 blocks CSRF and forged decisions before writes",async()=>{
 const before=writes;
 assert.equal((await handleMonitorOptimizePost(req({operation:"optimize.proposal.create",id:"p2",caseId:"c1",rationale:"x"},{origin:"https://evil.example"}),deps)).status,403);
 assert.equal((await handleMonitorOptimizePost(req({operation:"optimize.proposal.create",id:"p2",caseId:"c1",rationale:"x",approved:true}),deps)).status,403);
 assert.equal((await handleMonitorOptimizePost(req({operation:"monitor.metric.create",id:"m2",tenantId:"other"}),deps)).status,403);
 assert.equal(writes,before);
});
test("F5/F6 rejects unauthenticated, invalid and non-finite inputs",async()=>{
 const before=writes;
 assert.equal((await handleMonitorOptimizePost(req({operation:"optimize.proposal.create",id:"p2",caseId:"c1",rationale:"x"}),{...deps,authenticate:async()=>null})).status,401);
 assert.equal((await handleMonitorOptimizePost(req({operation:"monitor.metric.create",id:"m2",caseId:"c1",name:"SLA",unit:"%",baseline:86,target:"95",direction:"increase"}),deps)).status,400);
 assert.equal(writes,before);
});

test("F6 exige medição identificada e recusa desvio ou meta enviados pelo navegador",async()=>{
 const before=writes;
 const draft={operation:"optimize.proposal.create",id:"opt",caseId:"c1",rationale:"Desvio"};
 for(const extra of [{},{observationId:" "},{observationId:"v1",delta:-4},{observationId:"v1",targetMet:true}]){
  assert.equal((await handleMonitorOptimizePost(req({...draft,...extra}),deps)).status,400);
 }
 const lookup={operation:"optimize.trace",id:"opt"};
 const answer=await handleMonitorOptimizePost(req(lookup),{...deps,traceOptimization:async(p,id)=>{
  assert.equal(p,principal);assert.equal(id,"opt");return {id,delta:"-5"};
 }});
 assert.equal(answer.status,200);
 assert.equal(answer.headers.get("cache-control"),"no-store");
 assert.deepEqual(await answer.json(),{trace:{id:"opt",delta:"-5"}});
 assert.equal((await handleMonitorOptimizePost(req({...lookup,tenantId:"other"}),deps)).status,403);
 assert.equal(writes,before);
});
