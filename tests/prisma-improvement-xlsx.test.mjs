import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
import * as xlsx from "xlsx";
const cache=new Map();
function load(path){
 if(cache.has(path.href))return cache.get(path.href);
 const {outputText}=ts.transpileModule(readFileSync(path,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
 const exp={};new Function("exports","require",outputText)(exp,s=>s==="xlsx"?xlsx:load(new URL(s+".ts",path)));cache.set(path.href,exp);return exp;
}
const root=new URL("../src/lib/prisma/",import.meta.url);
const {parsePlanInput}=load(new URL("improvement-contract.ts",root));
const {buildPrismaImprovementXlsx}=load(new URL("improvement-xlsx.ts",root));
const data={criterionId:"P09",evidenceRef:"source-a",pain:"Fila sem monitoramento",action:"=2+2",benefit:"Rastrear a fila",additionalBenefit:"Distinguir exceções",front:"tecnologia",
 ai02:{proposalId:"12345678-1234-4678-8abc-123456789abc",proposalVersion:2,step:1}};
test("acionamento AI-02 só na frente Tecnologia e sem campos de autoridade",()=>{
 assert.deepEqual(parsePlanInput(data),data);
 for(const b of [{front:"capacitacao"},{front:"processos"},{tenantId:"outra"},{criterionId:"X99"},{pain:" "},{ai02:{...data.ai02,proposalVersion:1}}])
  assert.equal(parsePlanInput({...data,...b}),null);
 assert.equal(parsePlanInput({...data,front:"processos",ai02:null}).ai02,null);
});
test("XLSX genuíno e rastreável; textos continuam literais e benefícios não são ganhos realizados",()=>{
 const items=[{...data,id:"acao-a",evidenceId:"registro-e1",ai02State:"ready",advice:"Verificar o recorte"}];
 const context={assessmentId:"avaliacao-a",processId:"caso-a",scope:"Turno",periodStart:"2026-12-01",periodEnd:"2026-12-10",modelVersion:"0.3",calculationVersion:"1.0-draft"};
 const bytes=buildPrismaImprovementXlsx(context,items);
 assert.equal(Buffer.from(bytes).subarray(0,4).toString("hex"),"504b0304");
 const book=xlsx.read(bytes);
 assert.deepEqual(book.SheetNames,["Plano de ação","Rastreabilidade","Contexto"]);
 assert.equal(book.Sheets["Plano de ação"].D2.v,"=2+2");
 assert.equal(book.Sheets["Plano de ação"].D2.f,undefined);
 assert.deepEqual(xlsx.utils.sheet_to_json(book.Sheets.Rastreabilidade,{header:1})[1],
  ["acao-a","avaliacao-a","P09","registro-e1","source-a",data.ai02.proposalId,2,1,"Parecer disponível","Verificar o recorte"]);
 assert.match(book.Sheets.Contexto.B9.v,/não atribui tarefas/);
});
