import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const read = path => readFileSync(new URL(path,import.meta.url),"utf8");
test("main navigation enables Biblioteca and Agentes",()=>{
 const home=read("../src/app/page.tsx");
 assert.match(home,/label:"Biblioteca",href:"\/biblioteca"/);
 assert.match(home,/label:"Agentes de IA",href:"\/agentes"/);
 assert.doesNotMatch(home,/label:"Agentes de IA",icon:Bot/);
});
test("library and agents pages are navigable",()=>{
 assert.match(read("../src/app/biblioteca/page.tsx"),/Biblioteca de conhecimento/);
 assert.match(read("../src/app/agentes/page.tsx"),/Agentes de transformação/);
});
