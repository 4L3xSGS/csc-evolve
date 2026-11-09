import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const source = readFileSync(new URL("../src/lib/method-intelligence.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const testModule = {exports:{}};
new Function("module","exports",js)(testModule,testModule.exports);
const {recommendMethods} = testModule.exports;
test("one method for simple causal inquiry",()=>assert.deepEqual(recommendMethods({objective:"Investigate delay",goal:"causal"}).selectedMethods,["five-whys"]));
test("combination for complex causal inquiry",()=>assert.deepEqual(recommendMethods({objective:"Investigate delays",goal:"causal",complexity:"high"}).selectedMethods,["ishikawa","five-whys"]));
test("no formal method for simple action",()=>assert.equal(recommendMethods({objective:"Correct typo",goal:"simple-action"}).decision,"no_formal_method"));
test("insufficient quantitative evidence",()=>assert.equal(recommendMethods({objective:"Prioritize defects",goal:"prioritize"}).decision,"request_information"));
test("mandatory method is preserved",()=>assert.deepEqual(recommendMethods({objective:"Correct typo",goal:"simple-action",mandatoryMethods:["bpmn"]}).selectedMethods,["bpmn"]));
test("unknown mandatory method rejected",()=>assert.throws(()=>recommendMethods({objective:"X",goal:"simple-action",mandatoryMethods:["invalid"]})));

test("low-quality evidence requires more information",()=>assert.equal(recommendMethods({objective:"Investigate delay",goal:"causal",context:{evidenceQuality:"low"}}).decision,"request_information"));
test("urgent complex investigation uses minimal method",()=>assert.deepEqual(recommendMethods({objective:"Investigate delay",goal:"causal",complexity:"high",context:{timeConstraint:"urgent"}}).selectedMethods,["five-whys"]));
test("mandatory governance method survives low evidence",()=>assert.deepEqual(recommendMethods({objective:"Investigate delay",goal:"causal",mandatoryMethods:["bpmn"],context:{evidenceQuality:"low"}}).selectedMethods,["bpmn"]));
