import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../src/components/methodology-examples.tsx",import.meta.url),"utf8");
const model=readFileSync(new URL("../src/lib/evolve.ts",import.meta.url),"utf8");
const page=readFileSync(new URL("../src/app/jornada/[slug]/page.tsx",import.meta.url),"utf8");
function block(stage,next){const start=source.indexOf(" "+stage+":[");assert.ok(start>=0,stage+" cases missing");const end=next?source.indexOf(" "+next+":[",start):source.indexOf("\n};",start);return source.slice(start,end);}
for(const [stage,next,expected] of [["assess","execute",["Diagnóstico de maturidade","Mapa AS-IS e jornada","Backlog de oportunidades"]],["execute","monitor",["Desenho TO-BE","Plano de transformação","Especificação de automações"]]]){
 test(stage+" covers all 3 current products with real case, source and measured outcome",()=>{
  const b=block(stage,next);
  const entries=[...b.matchAll(/\{company:"([^"]+)",sector:"[^"]+",product:"([^"]+)",context:"[^"]+",relevance:"[^"]+",outcome:"([^"]+)",source:"(https:\/\/[^"]+)",caveat:"([^"]+)"\}/g)];
  assert.equal(entries.length,3,"Every product needs one full case");
  assert.deepEqual(entries.map(e=>e[2]),expected.map(e=>({"Diagnóstico de maturidade":"Diagnóstico de maturidade e oportunidades","Mapa AS-IS e jornada":"Mapeamento do processo atual","Backlog de oportunidades":"Priorização de oportunidades","Desenho TO-BE":"Desenho do processo futuro","Plano de transformação":"Planejamento da implantação","Especificação de automações":"Requisitos e automação"}[e])));
  for(const e of entries){assert.ok(e[1].length>2);assert.ok(e[3].length>15);assert.ok(e[4].startsWith("https://"));assert.ok(e[5].length>20);}
  for(const product of expected)assert.ok(model.includes('title:"'+product+'"'),product+" not found in catalog");
 });
}
test("every deliverable renders the case component by its stage and index",()=>{assert.match(page,/stage\.deliverables\.map\(\(d,i\)=>/);assert.match(page,/<MethodologyExamples stage=\{stage\.slug\} deliverable=\{d\} index=\{i\}\s*\/?>/);});
test("real case UI displays outcome and original source with attribution warning",()=>{for(const field of ["example.company","example.context","example.relevance","example.outcome","example.source","example.caveat"])assert.ok(source.includes(field),field);assert.ok(source.includes("Resultado documentado"));assert.ok(source.includes("não descrevem ferramentas comprovadamente utilizadas"));});
