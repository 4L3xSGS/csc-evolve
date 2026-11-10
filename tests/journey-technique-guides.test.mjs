import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../src/components/methodology-examples.tsx",import.meta.url),"utf8");
const interfaceSource=readFileSync(new URL("../src/components/technique-guide-card.tsx",import.meta.url),"utf8");
const catalog=readFileSync(new URL("../src/lib/evolve.ts",import.meta.url),"utf8");
const names=[...catalog.matchAll(/techniques:\[([^\]]+)\]/g)].flatMap(m=>[...m[1].matchAll(/"([^"]+)"/g)].map(x=>x[1]));
test("every technique in journey catalog has a detailed guide",()=>{assert.ok(names.length>=34);for(const name of new Set(names)){const key=JSON.stringify(name)+":{concept:";assert.ok(source.includes(key),"Missing guide: "+name);}});
test("every guide includes concept, application, output and reference",()=>{const entries=[...source.matchAll(/"([^"]+)":\{concept:"([^"]+)",application:"([^"]+)",output:"([^"]+)",reference:"([^"]+)"\}/g)];assert.equal(entries.length,34);for(const e of entries){for(const i of [2,3,4,5])assert.ok(e[i].length>=20,e[1]+" incomplete");}});
test("UI distinguishes conceptual sources and fictional practice",()=>{for(const phrase of ["O que é","Aplicação ilustrativa · NextDrop (fictício)","Entregável esperado","Referencial conceitual"])assert.ok(interfaceSource.includes(phrase));for(const phrase of ["BPM CBOK","BPTrends"])assert.ok(source.includes(phrase));});

test("all products use descriptive methodology without local exercise or checklist",()=>{
 assert.ok(source.includes("<TechniqueGuideCard"));
 for(const phrase of ["Como a técnica é aplicada na prática","Contexto e finalidade.","O que acontece durante a análise.","Como os resultados são validados.","Como apoia a decisão.","Critérios para a Inteligência Metodológica","revisão humana"])assert.ok(interfaceSource.includes(phrase),phrase);
 for(const forbidden of ["Campos de entrada","Passo a passo","Pré-avaliação metodológica","textarea","checkbox","<input","<select"])assert.ok(!interfaceSource.includes(forbidden),"Unexpected interactive field: "+forbidden);
});
