import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
const source=readFileSync(new URL("../src/lib/nextdrop-process-designer.ts",import.meta.url),"utf8");
const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
const mod={exports:{}};
new Function("module","exports",outputText)(mod,mod.exports);
const {parseDesignerResult,generateNextDropProposal,DesignerBusyError}=mod.exports;
const plan=()=>({title:"Piloto com clientes A+B",steps:[
 {action:"Medir fila e leitura por turno.",check:"Registre o volume a cada turno.",sources:[2,3]},
 {action:"Comparar SLA do piloto com a linha de base.",check:"Meça a proporção de pedidos no prazo.",sources:[1,3]}],
 limitation:"A capacidade por linha precisa ser confirmada."});
const envelope=(result=plan(),reason="stop")=>Response.json({choices:[{finish_reason:reason,message:{content:JSON.stringify(result)}}]});

test("resolves citations from curated synthetic evidence, not generated source labels",()=>{
 const p=parseDesignerResult(plan(),"qwen");
 assert.equal(p.agent,"process-designer");
 assert.deepEqual(p.steps[0].sources.map(s=>s.ref),["nextdrop-demo-capacidade","nextdrop-demo-piloto"]);
 assert.match(p.steps[1].sources[0].excerpt,/86%.*95%/);
});
test("rejects fabricated, missing, repeated, or uncorroborated citations",()=>{
 for(const bad of [[4],[],[1,1],["1"],[1.5]]) {
  const val=plan();val.steps[0].sources=bad;assert.throws(()=>parseDesignerResult(val,"qwen"));
 }
 const val=plan();val.steps.forEach(s=>s.sources=[1]);assert.throws(()=>parseDesignerResult(val,"qwen"));
});
test("rejects generated authorization and extra properties",()=>{
 assert.throws(()=>parseDesignerResult({...plan(),executionAuthorized:true},"qwen"));
 const val=plan();val.steps[0].sourceUrl="https://invalid.test";assert.throws(()=>parseDesignerResult(val,"qwen"));
});
test("requires actionable bounded steps and a stated limitation",()=>{
 for (const v of [{...plan(),steps:[]},{...plan(),title:"X".repeat(141)},{...plan(),limitation:" "}])
  assert.throws(()=>parseDesignerResult(v,"qwen"));
});
test("sends only synthetic case input to an immutable loopback address",async()=>{
 const result=await generateNextDropProposal("3226","qwen",async(url,init)=>{
   assert.equal(url,"http://127.0.0.1:3226/v1/chat/completions");
   assert.equal(init.redirect,"error");assert.equal(init.headers.authorization,undefined);
   const payload=JSON.parse(init.body); const input=JSON.parse(payload.messages[1].content);
   assert.deepEqual(Object.keys(input).sort(),["evidence","objective"]);
   assert.equal(input.evidence.length,3); assert.equal(payload.response_format.type,"json_schema");
   return envelope();
 });
 assert.equal(result.model,"qwen");
});
test("fails on configuration, unavailable/truncated/oversized output without inventing a proposal",async()=>{
 await assert.rejects(generateNextDropProposal("https://other.invalid","qwen",()=>assert.fail()));
 await assert.rejects(generateNextDropProposal("3226",undefined,()=>assert.fail()));
 await assert.rejects(generateNextDropProposal("3226","qwen",async()=>new Response(null,{status:503})));
 await assert.rejects(generateNextDropProposal("3226","qwen",async()=>envelope(plan(),"length")));
 await assert.rejects(generateNextDropProposal("3226","qwen",async()=>new Response("x".repeat(32769))));
});
test("admits one concurrent local generation per process and recovers after completion",async()=>{
 let release;
 const active=generateNextDropProposal("3226","qwen",()=>new Promise(resolve=>{release=resolve;}));
 try{await assert.rejects(generateNextDropProposal("3226","qwen",()=>assert.fail()),DesignerBusyError);}
 finally{release(envelope());await active;}
 assert.equal((await generateNextDropProposal("3226","qwen",async()=>envelope())).agent,"process-designer");
});
