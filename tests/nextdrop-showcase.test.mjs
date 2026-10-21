import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const base=new URL("../src/app/casos/nextdrop/",import.meta.url);
const showcase=readFileSync(new URL("page.tsx",base),"utf8");
const previews=readFileSync(new URL("entregaveis/[slug]/page.tsx",base),"utf8");
const visuals=readFileSync(new URL("entregaveis/visuals.tsx",base),"utf8");
test("eight previews have distinct routes and matching visual branches",()=>{
 const slugs=["diagnostico-executivo","mapa-as-is","maturidade","riscos-controles","oportunidades","roadmap","business-case","plano-validacao"];
 for(const slug of slugs){assert.ok(showcase.includes(slug),slug);assert.ok(previews.includes(slug),slug);assert.ok(visuals.includes(`case "${slug}"`),slug);}
 assert.equal((visuals.match(/case "/g)||[]).length,8);
 assert.match(previews,/generateStaticParams/);
});
test("preview navigation and responsive layouts",()=>{
 assert.match(showcase,/Abrir prévia do entregável/);
 assert.match(previews,/Próximo entregável/);
 assert.match(previews,/Voltar aos oito entregáveis/);
 assert.match(visuals,/md:grid-cols-4/);
 assert.match(visuals,/md:grid-cols-3/);
});
test("claims distinguish illustrative graphics from audited measurements",()=>{
 assert.match(visuals,/nenhum score numérico/i);
 assert.match(visuals,/NÃO é benefício recuperável comprovado/);
 assert.match(visuals,/não validado em BPMN/);
 assert.match(previews,/não é diagnóstico auditado/i);
 assert.doesNotMatch(visuals,/value=\{80\}|value=\{25\}/);
});
