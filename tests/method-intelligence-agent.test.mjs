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
const {reviewAgentProposal,METHOD_PROFILES}=load("../src/lib/method-intelligence-agent.ts",{"./method-intelligence":base});
const request={objective:"Prioritize defects",goal:"prioritize",quantitativeDataAvailable:true};
const proposal={objective:request.objective,goal:request.goal,candidateMethods:["pareto"],reasoning:"Use categorized frequency data",evidenceReferences:["dataset-1"]};
test("catalog profiles cover all methods",()=>assert.deepEqual(new Set(METHOD_PROFILES.map(x=>x.id)),new Set(base.METHODS.map(x=>x.id))));
test("accept valid proposal only for human review",()=>{const result=reviewAgentProposal(request,proposal);assert.equal(result.status,"accepted_for_human_review");assert.equal(result.recommendation.requiresHumanApproval,true)});
test("reject Pareto without quantitative data",()=>assert.equal(reviewAgentProposal({...request,quantitativeDataAvailable:false},proposal).status,"rejected"));
test("reject omitted mandatory method",()=>assert.equal(reviewAgentProposal({...request,mandatoryMethods:["bpmn"]},proposal).status,"rejected"));
test("reject unknown proposed method",()=>assert.equal(reviewAgentProposal(request,{...proposal,candidateMethods:["unknown"]}).status,"rejected"));
test("reject missing rationale",()=>assert.equal(reviewAgentProposal(request,{...proposal,reasoning:" "}).status,"rejected"));
test("reject missing objective",()=>assert.equal(reviewAgentProposal({...request,objective:""},{...proposal,objective:""}).status,"rejected"));
