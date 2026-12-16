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
import * as xls from "xlsx";
const {buildImprovementWorkbook}=load("nextdrop-improvement-xls",path=>{assert.equal(path,"xlsx");return xls;});
const build=(choices)=>buildImprovementWorkbook("proposta-de-teste",{approvedVersion:2,qualityVersion:1,steps:choices.map(([choice,evidenceRef],i)=>({
 step:i+1,choice,evidenceRef,action:"=2+2",prerequisite:"Pré-requisito",verification:"Conferir dados",fallback:"Retomar manual",reviewCheck:"Verificar"}))});
const open=(choices)=>xls.read(build(choices),{type:"array"});
test("exporta Excel BIFF8, com ações, dores, benefícios e três frentes; textos ficam inertes",()=>{
 const choices=[["adiar","nextdrop-demo-capacidade"],["coleta","nextdrop-demo-piloto"],["alerta","nextdrop-demo-sla"]];
 assert.equal(Buffer.from(build(choices)).subarray(0,8).toString("hex"),"d0cf11e0a1b11ae1");
 const book=open(choices);
 assert.deepEqual(book.SheetNames,["Plano de melhorias","Verificação e evidências","Leitura e rastreabilidade"]);
 const rows=xls.utils.sheet_to_json(book.Sheets["Plano de melhorias"]);
 assert.deepEqual(rows.map(r=>r["Frente principal"]),["Processos","Tecnologia","Capacitação","Tecnologia"]);
 assert.ok(rows.every(r=>r["Ação de melhoria"]&&r["Dor tratada"]&&r["Benefício esperado"]&&r["Benefícios adicionais esperados"]));
 assert.match(rows[2].Situação,/condicionado/);
 const cell=book.Sheets["Verificação e evidências"].B2;
 assert.equal(cell.v,"=2+2");assert.equal(cell.t,"s");assert.equal(cell.f,undefined);
});
test("sem evidência suficiente, não inventa dor nem benefício operacional",()=>{
 const book=open([["adiar",null]]);
 const rows=xls.utils.sheet_to_json(book.Sheets["Plano de melhorias"]);
 assert.equal(rows.length,1);
 assert.match(rows[0]["Dor tratada"],/não comprovada/);
 assert.equal(rows[0]["Benefícios adicionais esperados"],"Benefício operacional ainda não estimado.");
 assert.equal(rows[0]["Frente principal"],"Processos");
});
