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
