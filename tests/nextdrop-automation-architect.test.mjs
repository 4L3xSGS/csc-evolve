import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
const load=(name,require=()=>assert.fail("Unexpected import"))=>{
 const file=readFileSync(new URL("../src/lib/"+name+".ts",import.meta.url),"utf-8");
 const {outputText}=ts.transpileModule(file,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
 const mod={exports:{}}; new Function("module","exports","require",outputText)(mod,mod.exports,require);
 return mod.exports;
};
const source=load("nextdrop-process-designer");
const {parseAutomationArchitecture,architectNextDropAutomation}=load("nextdrop-automation-architect",(name)=>{
 assert.equal(name,"./nextdrop-process-designer");return source;
});
const input=(refs=[2,3,1])=>{
 const design=source.parseDesignerResult({title:"Piloto",steps:[
  {action:"Medir por linha",check:"Contar",sources:[2]},
  {action:"Capturar leituras A+B",check:"Validar",sources:[3]},
  {action:"Comparar SLA",check:"Reconciliar",sources:[1]}],limitation:"Escopo de capacidade a validar."},"designer");
 return {design,version:2,quality:{agent:"quality-reviewer",model:"reviewer",reviewedVersion:1,humanDecisionRequired:true,
 executionAuthorized:false,steps:refs.map((ref,i)=>({step:i+1,primarySource:source.caseEvidence[ref-1]??null,
 assessment:ref?"partial":"insufficient",missingCheck:"Revisar evidência."}))}};
};
const valid={etapa_1:"manual",etapa_2:"coleta",etapa_3:"alerta"};
test("AI-02 describes risks, prerequisites, checks and fallback without authorizing execution",()=>{
 const r=parseAutomationArchitecture(valid,input(),"local");
 assert.equal(r.executionAuthorized,false);
 assert.equal(r.status,"draft_for_human_review");
 assert.equal(r.approvedVersion,2);
 assert.deepEqual(r.steps.map(s=>s.choice),["manual","coleta","alerta"]);
 for(const s of r.steps){for(const key of ["risk","prerequisite","verification","fallback","evidenceRef"]) assert.ok(s[key]);}
 assert.match(r.steps[1].recommendation,/sem alterar o fluxo/);
 assert.match(r.steps[2].recommendation,/permanece humana/);
});
test("AI-02 cannot convert uncertain capacity into automation or treat absent evidence as approval",()=>{
 assert.throws(()=>parseAutomationArchitecture({...valid,etapa_1:"coleta"},input(),"local"));
 assert.throws(()=>parseAutomationArchitecture(valid,input([2,0,1]),"local"));
 const x=parseAutomationArchitecture({...valid,etapa_2:"adiar"},input([2,0,1]),"local");
 assert.equal(x.steps[1].riskLevel,"blocked");
 assert.equal(x.steps[1].evidenceRef,null);
});
test("AI-02 rejects stale or forged evidence, missing steps or extra fields",()=>{
 assert.throws(()=>parseAutomationArchitecture(valid,{...input(),version:3},"local"));
 assert.throws(()=>parseAutomationArchitecture(valid,input([2,1,1]),"local"));
 assert.throws(()=>parseAutomationArchitecture({...valid,approve:true},input(),"local"));
 assert.throws(()=>parseAutomationArchitecture({etapa_1:"manual"},input(),"local"));
});
test("AI-02 uses allowlisted structured model output over loopback and has no fallback fabrication",async()=>{
 const x=await architectNextDropAutomation(input(),"3226","local",async(url,init)=>{
  assert.equal(url,"http://127.0.0.1:3226/v1/chat/completions");
  const body=JSON.parse(init.body);
  assert.deepEqual(body.response_format.json_schema.schema.properties.etapa_1.enum,["manual","adiar"]);
  assert.equal(body.tools,undefined);
  return Response.json({choices:[{finish_reason:"stop",message:{content:JSON.stringify(valid)}}]});
 });
 assert.equal(x.model,"local");
 await assert.rejects(architectNextDropAutomation(input(),"3226","local",async()=>new Response("",{status:503})));
});
