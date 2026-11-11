import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name);
  const source = readFileSync(new URL("../src/lib/" + name + ".ts", import.meta.url), "utf8");
  const js = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
  const mod = {exports:{}}; cache.set(name,mod.exports);
  new Function("module","exports","require",js)(mod,mod.exports,(p)=>load(p.replace("./","")));
  return mod.exports;
}
const {explainMethodDecision} = load("method-decision-explanation");
test("high-risk context warns and never authorizes execution",()=>{
 const r=explainMethodDecision({objective:"Investigate failures",goal:"causal",context:{operationalRisk:"high"}});
 assert.equal(r.executionAuthorized,false);
 assert.ok(r.reviewWarnings.some(x=>x.includes("High operational risk")));
 assert.equal(r.requiresHumanApproval,true);
});
test("simple action can require no formal method",()=>{
 const r=explainMethodDecision({objective:"Correct typo",goal:"simple-action"});
 assert.equal(r.decision,"no_formal_method");
 assert.deepEqual(r.methodJustifications,[]);
});
test("poor evidence requests information",()=>{
 const r=explainMethodDecision({objective:"Investigate delays",goal:"causal",context:{evidenceQuality:"low"}});
 assert.equal(r.decision,"request_information");
 assert.ok(r.reviewWarnings.length);
});
test("mandatory methods remain traceable",()=>{
 const r=explainMethodDecision({objective:"Correct typo",goal:"simple-action",mandatoryMethods:["bpmn"]});
 assert.equal(r.methodJustifications[0].methodId,"bpmn");
 assert.match(r.methodJustifications[0].reason,/Mandatory/);
});
