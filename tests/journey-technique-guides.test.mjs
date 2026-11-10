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

test("interactive guides are mounted on all product techniques",()=>{assert.ok(source.includes("<TechniqueGuideCard"));for(const phrase of ["Passo a passo","Esquema conceitual","Campos de entrada","Pré-avaliação metodológica","simulação local","não é persistido","revisão humana"])assert.ok(interfaceSource.includes(phrase),phrase);});
test("methodological preview requires explicit objective and adequate self-declared evidence",()=>{assert.ok(interfaceSource.includes("!goal.trim()"));assert.ok(interfaceSource.includes("!evidenceReady"));assert.ok(interfaceSource.includes("não aplicar automaticamente")||interfaceSource.includes("Não aplicar automaticamente"));});
