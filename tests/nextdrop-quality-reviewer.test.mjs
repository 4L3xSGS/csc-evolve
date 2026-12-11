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
const {parseQualityReport,reviewNextDropDesign}=load("nextdrop-quality-reviewer",(path)=>{
 assert.equal(path,"./nextdrop-process-designer");return source;
});
const design=source.parseDesignerResult({title:"Piloto",steps:[
 {action:"Medir capacidade",check:"Contar leitura por turno",sources:[2]},
 {action:"Comparar SLA",check:"Comparar a taxa no prazo",sources:[1,3]}],
 limitation:"Não há dado real de capacidade."},"designer");
const good=()=>({etapa_1:{fonte:2,pendencia:"Registrar capacidade por linha e por turno."},
 etapa_2:{fonte:0,pendencia:"Obter medições reais de SLA dos clientes A+B."}});
test("one primary citation per step and no authorization even with a positive finding",()=>{
 const result=parseQualityReport(good(),design,"reviewer",1);
 assert.deepEqual(result.steps.map(r=>r.primarySource?.ref??null),["nextdrop-demo-capacidade",null]);
 assert.deepEqual(result.steps.map(r=>r.assessment),["partial","insufficient"]);
 assert.equal(result.reviewedVersion,1);
 assert.equal(result.executionAuthorized,false);assert.equal(result.humanDecisionRequired,true);
});
test("blocks invented or not cited sources",()=>{
 for(const fonte of [1,3,4,-1,2.5,"2",null]) {const raw=good();raw.etapa_1.fonte=fonte;
  assert.throws(()=>parseQualityReport(raw,design,"reviewer",1));}
});
test("rejects omitted steps, long text, extras and fabricated approval",()=>{
 const raw=good();
 for(const bad of [{etapa_1:raw.etapa_1},{...raw,approved:true},{...raw,etapa_3:raw.etapa_1},
   {...raw,etapa_2:{fonte:1,pendencia:"x".repeat(251)}},{...raw,etapa_2:{fonte:1,pendencia:" "}}])
   assert.throws(()=>parseQualityReport(bad,design,"reviewer",1));
});
test("sends only the synthetic draft steps and curated excerpts to the same fixed loopback model",async()=>{
 const result=await reviewNextDropDesign(design,1,"3226","reviewer",async(url,init)=>{
  assert.equal(url,"http://127.0.0.1:3226/v1/chat/completions");
  const payload=JSON.parse(init.body);
  assert.equal(payload.response_format.json_schema.name,"quality_reviewer");
  assert.deepEqual(payload.response_format.json_schema.schema.properties.etapa_1.properties.fonte.enum,[0,2]);
  assert.deepEqual(Object.keys(JSON.parse(payload.messages[1].content)),["sources","steps"]);
  return Response.json({choices:[{finish_reason:"stop",message:{content:JSON.stringify(good())}}]});
 });
 assert.equal(result.agent,"quality-reviewer");
});
test("rejects bad model output rather than substituting a report",async()=>{
 await assert.rejects(reviewNextDropDesign(design,1,"3226","reviewer",async()=>new Response(null,{status:503})));
});
