import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { transpileModule, ModuleKind, ScriptTarget } from "typescript";
const require=createRequire(import.meta.url);
const load=(path,deps={})=>{const js=transpileModule(readFileSync(new URL(path,import.meta.url),"utf8"),{compilerOptions:{module:ModuleKind.CommonJS,target:ScriptTarget.ES2022}}).outputText;const m={exports:{}};new Function("module","exports","require",js)(m,m.exports,n=>deps[n]??require(n));return m.exports;};
const access=load("../src/lib/assess-evidence-repository.ts");
const {SqlEvidenceStore}=load("../src/lib/assess-evidence-sql.ts",{"./assess-evidence-repository":access});
const ctx={tenantId:"tenant-A",actorId:"reviewer",permissions:["evidence:read","evidence:write","evidence:review"]};
const rec={id:"ev1",tenantId:"tenant-A",assessmentId:"a1",kind:"interview",source:"interview",capturedAt:"2026-10-22T10:00:00Z",review:"pending"};
test("every query is executed after tenant scope is set inside a transaction",async()=>{
 const calls=[];const db={transaction:async fn=>fn({run:async(sql,params)=>{calls.push({sql,params});return sql.startsWith("SELECT payload")?[]:[];}})};
 const store=new SqlEvidenceStore(db);
 await store.insert(ctx,rec);
 await store.list(ctx,"a1");
 assert.equal(calls.filter(x=>x.sql.startsWith("SELECT set_config")).length,2);
 assert.equal(calls[0].params[0],"tenant-A");
 assert.ok(calls[1].sql.startsWith("INSERT"));
 assert.ok(calls[3].sql.startsWith("SELECT payload"));
});
test("unauthorized and cross-tenant writes do not reach database",async()=>{
 let calls=0;const db={transaction:async fn=>{calls++;return fn({run:async()=>[]});}};
 const store=new SqlEvidenceStore(db);
 await assert.rejects(store.insert(ctx,{...rec,tenantId:"tenant-B"}),/access denied/);
 await assert.rejects(store.list({...ctx,permissions:[]},"a1"),/access denied/);
 assert.equal(calls,0);
});
test("review is conditional and rejects missing or already reviewed records",async()=>{
 const calls=[];const db={transaction:async fn=>fn({run:async(sql,params)=>{calls.push({sql,params});return [];}})};
 const store=new SqlEvidenceStore(db);
 await assert.rejects(store.updateReview(ctx,"a1","ev1","accepted","2026-10-22T11:00:00Z"),/already reviewed/);
 assert.ok(calls[1].sql.includes("payload->>'review'='pending'"));
});
