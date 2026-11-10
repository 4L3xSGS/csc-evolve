import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name);
  const source = readFileSync(new URL("../src/lib/"+name+".ts",import.meta.url),"utf8");
  const js = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
  const module = {exports:{}}; cache.set(name,module.exports);
  new Function("module","exports","require",js)(module,module.exports,(path)=>load(path.replace("./","")));
  return module.exports;
}
const {prepareIntegratedDecision} = load("integrated-agent-decision");
const base = { objectiveId:"nextdrop", tenantId:"tenant-a", authenticatedTenantId:"tenant-a", objective:"Investigate delivery SLA gap", phase:"execute", evidenceRefs:["sla-86","target-95"], evidence:[{ref:"sla-86",verified:true},{ref:"target-95",verified:true}], approvedByHuman:false, method:{goal:"causal",complexity:"low"} };
test("NextDrop EXECUTE selects minimum method and agent, never authorizes execution",()=>{const d=prepareIntegratedDecision(base);assert.equal(d.status,"awaiting_human_review");assert.deepEqual(d.methods.selectedMethods,["five-whys"]);assert.deepEqual(d.selectedAgents,["process-designer"]);assert.equal(d.executionAuthorized,false);assert.equal(d.requiresHumanApproval,true);assert.ok(d.rejectedAlternatives.length>0);});
test("NextDrop ASSESS does not invoke operational agents",()=>assert.deepEqual(prepareIntegratedDecision({...base,phase:"assess"}).selectedAgents,[]));
test("NextDrop MONITOR does not invoke operational agents",()=>assert.deepEqual(prepareIntegratedDecision({...base,phase:"monitor"}).selectedAgents,[]));
test("no formal method is allowed for simple correction",()=>{const d=prepareIntegratedDecision({...base,method:{goal:"simple-action"}});assert.equal(d.methods.decision,"no_formal_method");assert.deepEqual(d.methods.selectedMethods,[]);});
test("tenant mismatch blocks",()=>assert.equal(prepareIntegratedDecision({...base,authenticatedTenantId:"tenant-b"}).status,"blocked"));
test("missing evidence asks for evidence",()=>assert.equal(prepareIntegratedDecision({...base,evidenceRefs:[],evidence:[]}).status,"needs_evidence"));
test("unverified evidence cannot proceed",()=>assert.equal(prepareIntegratedDecision({...base,evidence:[{ref:"sla-86",verified:false},{ref:"target-95",verified:true}]}).status,"needs_evidence"));
test("duplicate evidence cannot proceed",()=>assert.equal(prepareIntegratedDecision({...base,evidenceRefs:["sla-86","sla-86"]}).status,"needs_evidence"));
test("insufficient data blocks Pareto selection",()=>assert.equal(prepareIntegratedDecision({...base,method:{goal:"prioritize"}}).status,"needs_evidence"));
test("unknown mandatory method blocks",()=>assert.equal(prepareIntegratedDecision({...base,method:{goal:"causal",mandatoryMethods:["unknown"]}}).status,"blocked"));
test("prior human approval does not bypass gate",()=>assert.equal(prepareIntegratedDecision({...base,approvedByHuman:true}).executionAuthorized,false));
