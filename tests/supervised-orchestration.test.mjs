import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name);
  const source = readFileSync(new URL("../src/lib/" + name + ".ts", import.meta.url), "utf8");
  const js = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
  const mod={exports:{}};cache.set(name,mod.exports);
  new Function("module","exports","require",js)(mod,mod.exports,(p)=>load(p.replace("./","")));
  return mod.exports;
}
const {prepareSupervisedOrchestration}=load("supervised-orchestration");
const base={objectiveId:"nextdrop",tenantId:"tenant-a",authenticatedTenantId:"tenant-a",objective:"Improve delivery SLA",phase:"execute",evidenceRefs:["sla-86"],evidence:[{ref:"sla-86",verified:true}],approvedByHuman:false,method:{goal:"causal",complexity:"low"}};
test("NextDrop A3 produces review-only minimum-capability proposal",()=>{
 const p=prepareSupervisedOrchestration(base);
 assert.equal(p.status,"awaiting_human_review");
 assert.deepEqual(p.selectedAgents,["process-designer"]);
 assert.deepEqual(p.selectedMethods,["five-whys"]);
 assert.equal(p.governance.executionAuthorized,false);
 assert.equal(p.governance.auditRequired,true);
 assert.equal(p.governance.evidenceVerifiedByCaller,false);
});
test("tenant mismatch blocks and clears operational agents",()=>{
 const p=prepareSupervisedOrchestration({...base,authenticatedTenantId:"tenant-b"});
 assert.equal(p.status,"blocked");
 assert.deepEqual(p.selectedAgents,[]);
});
test("unverified evidence cannot be scheduled",()=>{
 const p=prepareSupervisedOrchestration({...base,evidence:[{ref:"sla-86",verified:false}]});
 assert.equal(p.status,"needs_evidence");
 assert.deepEqual(p.selectedAgents,[]);
});
test("prior approval never bypasses current human gate",()=>{
 const p=prepareSupervisedOrchestration({...base,approvedByHuman:true});
 assert.equal(p.governance.executionAuthorized,false);
 assert.equal(p.governance.requiresHumanApproval,true);
});
test("simple action can skip formal methodology",()=>{
 const p=prepareSupervisedOrchestration({...base,method:{goal:"simple-action"}});
 assert.deepEqual(p.selectedMethods,[]);
});
