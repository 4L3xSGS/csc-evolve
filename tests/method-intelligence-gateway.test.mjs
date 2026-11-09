import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
function load(path, dependencies={}) {
 const source=readFileSync(new URL(path,import.meta.url),"utf8");
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 const mod={exports:{}};
 new Function("module","exports","require",js)(mod,mod.exports,id=>dependencies[id]??(()=>{throw new Error("Unknown module: "+id)})());
 return mod.exports;
}
const base=load("../src/lib/method-intelligence.ts");
const agent=load("../src/lib/method-intelligence-agent.ts",{"./method-intelligence":base});
const gateway=load("../src/lib/method-intelligence-gateway.ts",{"./method-intelligence":base,"./method-intelligence-agent":agent});
const request={objective:"Prioritize defects",goal:"prioritize",quantitativeDataAvailable:true};
const proposal={objective:request.objective,goal:request.goal,candidateMethods:["pareto"],reasoning:"Use frequency data",evidenceReferences:["dataset-1"]};
test("prompt includes explicit minimal-method instruction",()=>assert.match(gateway.createMethodSelectionPrompt(request).system,/smallest sufficient method set/));
test("parses valid proposal",()=>assert.deepEqual(gateway.parseAgentProposal(proposal),proposal));
test("rejects malformed candidate method",()=>assert.equal(gateway.parseAgentProposal({...proposal,candidateMethods:["made-up"]}),null));
test("rejects excessive evidence references",()=>assert.equal(gateway.parseAgentProposal({...proposal,evidenceReferences:Array(51).fill("x")}),null));
test("valid proposal requires human review",async()=>{const r=await gateway.invokeMethodAdvisor({generateStructured:async()=>proposal},request);assert.equal(r.status,"review_required");assert.equal(r.result.recommendation.requiresHumanApproval,true)});
test("provider failure falls back",async()=>{const r=await gateway.invokeMethodAdvisor({generateStructured:async()=>{throw Error("unavailable")}},request);assert.equal(r.status,"fallback")});
test("insufficient evidence cannot be bypassed by model",async()=>{const r=await gateway.invokeMethodAdvisor({generateStructured:async()=>proposal},{...request,quantitativeDataAvailable:false});assert.equal(r.status,"fallback")});
