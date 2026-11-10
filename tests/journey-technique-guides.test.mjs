import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../src/components/methodology-examples.tsx",import.meta.url),"utf8");
const catalog=readFileSync(new URL("../src/lib/evolve.ts",import.meta.url),"utf8");
const names=[...catalog.matchAll(/techniques:\[([^\]]+)\]/g)].flatMap(m=>[...m[1].matchAll(/"([^"]+)"/g)].map(x=>x[1]));
test("every technique in journey catalog has a detailed guide",()=>{assert.ok(names.length>=34);for(const name of new Set(names)){const key=JSON.stringify(name)+":{concept:";assert.ok(source.includes(key),"Missing guide: "+name);}});
test("every guide includes concept, application, output and reference",()=>{const entries=[...source.matchAll(/"([^"]+)":\{concept:"([^"]+)",application:"([^"]+)",output:"([^"]+)",reference:"([^"]+)"\}/g)];assert.equal(entries.length,34);for(const e of entries){for(const i of [2,3,4,5])assert.ok(e[i].length>=20,e[1]+" incomplete");}});
test("UI distinguishes conceptual sources and fictional practice",()=>{for(const phrase of ["O que é:","Exemplo prático (NextDrop — fictício):","Entregável esperado:","Referencial conceitual:","BPM CBOK","BPTrends"])assert.ok(source.includes(phrase));});
