import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { transpileModule, ModuleKind, ScriptTarget } from "typescript";
const require = createRequire(import.meta.url);
const load = (path, deps={}) => {
 const js=transpileModule(readFileSync(new URL(path,import.meta.url),"utf8"),{compilerOptions:{module:ModuleKind.CommonJS,target:ScriptTarget.ES2022}}).outputText;
 const m={exports:{}};
 new Function("module","exports","require",js)(m,m.exports,name=>deps[name]??require(name));
 return m.exports;
};
const access=load("../src/lib/assess-evidence-repository.ts");
const {InMemoryEvidenceStore}=load("../src/lib/assess-evidence-memory.ts",{"./assess-evidence-repository":access});
const ctx=(tenantId,permissions,actorId="user")=>({tenantId,permissions,actorId});
const record=(tenantId)=>({id:"same-id",tenantId,assessmentId:"assess",kind:"interview",source:"interview",capturedAt:"2026-10-22T10:00:00Z",review:"pending"});
test("tenants with identical assessment and evidence IDs remain isolated",async()=>{
 const store=new InMemoryEvidenceStore();
 await store.insert(ctx("A",["evidence:write"]),record("A"));
 await store.insert(ctx("B",["evidence:write"]),record("B"));
 assert.equal((await store.list(ctx("A",["evidence:read"]),"assess")).length,1);
 assert.equal((await store.list(ctx("B",["evidence:read"]),"assess")).length,1);
 assert.equal((await store.get(ctx("C",["evidence:read"]),"assess","same-id")),null);
});
test("cross-tenant insert and missing permissions are denied",async()=>{
 const store=new InMemoryEvidenceStore();
 await assert.rejects(store.insert(ctx("A",["evidence:write"]),record("B")),/access denied/);
 await assert.rejects(store.insert(ctx("A",["evidence:read"]),record("A")),/access denied/);
});
test("review requires reviewer permission, persists reviewer and cannot be repeated",async()=>{
 const store=new InMemoryEvidenceStore();
 await store.insert(ctx("A",["evidence:write"]),record("A"));
 await assert.rejects(store.updateReview(ctx("A",["evidence:read"]),"assess","same-id","accepted","2026-10-22T11:00:00Z"),/access denied/);
 await store.updateReview(ctx("A",["evidence:review"],"reviewer-1"),"assess","same-id","accepted","2026-10-22T11:00:00Z");
 const result=await store.get(ctx("A",["evidence:read"]),"assess","same-id");
 assert.equal(result.reviewerId,"reviewer-1");
 assert.equal(result.review,"accepted");
 await assert.rejects(store.updateReview(ctx("A",["evidence:review"]),"assess","same-id","rejected","2026-10-22T12:00:00Z"),/already finalized/);
});
test("returned evidence is copied, so callers cannot mutate stored records",async()=>{
 const store=new InMemoryEvidenceStore();
 await store.insert(ctx("A",["evidence:write"]),record("A"));
 const item=await store.get(ctx("A",["evidence:read"]),"assess","same-id");
 item.source="tampered";
 assert.equal((await store.get(ctx("A",["evidence:read"]),"assess","same-id")).source,"interview");
});
