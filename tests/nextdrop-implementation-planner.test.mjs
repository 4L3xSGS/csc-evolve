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
const {parseImplementationPlan,planNextDropImplementation}=load("nextdrop-implementation-planner",(path)=>{
 assert.equal(path,"./nextdrop-process-designer");return source;
});
const design=source.parseDesignerResult({title:"Piloto",steps:[
 {action:"Medir capacidade",check:"Contar pacotes por turno",sources:[2]},
 {action:"Comparar SLA",check:"Comparar taxa no prazo",sources:[1,3]}],
 limitation:"Não há dado real de capacidade."},"designer");
const input=()=>({design,version:2,quality:{agent:"quality-reviewer",model:"qr",reviewedVersion:1,
 humanDecisionRequired:true,executionAuthorized:false,steps:[
  {step:1,primarySource:design.steps[0].sources[0],assessment:"partial",missingCheck:"Medir por linha."},
  {step:2,primarySource:null,assessment:"insufficient",missingCheck:"Medir SLA nos clientes A+B."}]}});
const good=()=>({etapa_1:{papel:"operacoes"},
 etapa_2:{papel:"desempenho"}});
test("approved design becomes advisory tasks with deterministic dependencies and inherited evidence gaps",()=>{
 const x=parseImplementationPlan(good(),input(),"qwen");
 assert.equal(x.approvedVersion,2);assert.equal(x.qualityVersion,1);assert.equal(x.executionAuthorized,false);
 assert.equal(x.status,"draft_for_human_review");
 assert.equal(x.steps[0].task,"Medir capacidade");
 assert.deepEqual(x.steps.map(s=>s.dependsOn),[[],["ND-P1"]]);
 assert.deepEqual(x.steps.map(s=>s.evidenceRefs),[["nextdrop-demo-capacidade"],[]]);
 assert.deepEqual(x.steps.map(s=>s.mustResolveEvidenceGap),[false,true]);
 assert.match(x.steps[0].acceptance,/confirmar a unidade/);
 assert.match(x.steps[1].acceptance,/Registrar evidência suficiente/);
 assert.ok(x.steps.every(s=>!s.acceptance.includes("1.200")));
});
test("rejects stale review, mismatched steps, and unverified reference",()=>{
 const x=input();assert.throws(()=>parseImplementationPlan(good(),{...x,version:3},"qwen"));
 x.quality.steps[0].primarySource=design.steps[1].sources[0];
 assert.throws(()=>parseImplementationPlan(good(),x,"qwen"));
 const y=input();y.quality.steps[0].step=2;
 assert.throws(()=>parseImplementationPlan(good(),y,"qwen"));
});
test("rejects new actions, authority fields, unknown people and model-authored acceptance criteria or thresholds",()=>{
 const x=good(); for(const more of [{...x,executionAuthorized:true},
  {...x,etapa_1:{...x.etapa_1,task:"Executar agora"}},
  {...x,etapa_2:{papel:"Nome real",criterio:"Medir"}},
  {...x,etapa_1:{papel:"operacoes",criterio:"\n"}},
  {etapa_1:x.etapa_1}, {...x,etapa_1:{...x.etapa_1,criterio:"Atingir 1.200 pacotes/hora"}}])assert.throws(()=>parseImplementationPlan(more,input(),"qwen"));
});
test("calls only the local synthetic adapter and uses proposed project roles",async()=>{
 const p=await planNextDropImplementation(input(),"3226","qwen",async(url,init)=>{
  assert.equal(url,"http://127.0.0.1:3226/v1/chat/completions");
  const v=JSON.parse(init.body);assert.equal(v.response_format.json_schema.name,"implementation_planner");
  assert.deepEqual(Object.keys(JSON.parse(v.messages[1].content)),["etapas"]);
  return Response.json({choices:[{finish_reason:"stop",message:{content:JSON.stringify(good())}}]});
 });
 assert.equal(p.steps[0].ownerRole,"Operações");
});
test("no fabricated plan on model outage",async()=>{
 await assert.rejects(planNextDropImplementation(input(),"3226","qwen",async()=>new Response(null,{status:503})));
});
