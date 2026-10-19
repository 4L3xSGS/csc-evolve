import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { test } from "node:test";
import { join } from "node:path";

const root = process.cwd();
const home = readFileSync(join(root, "src/app/page.tsx"), "utf8");
const journey = readFileSync(join(root, "src/lib/evolve.ts"), "utf8");

for (const stage of ["assess", "execute", "monitor", "optimize"]) {
  test(`landing stage ${stage} links to a valid journey route`, () => {
    const destination = `/jornada/${stage}`;
    assert.ok(home.includes(`href:"${destination}"`), `Missing direct stage route: ${destination}`);
    assert.ok(journey.includes(`slug:"${stage}"`), `Unknown stage slug: ${stage}`);
    assert.ok(existsSync(join(root, "src/app/jornada/[slug]/page.tsx")));
  });
}
test("monitor never points to the generic executive dashboard", () => {
  assert.doesNotMatch(home, /name:"Monitor"[^\n]*href:"\/operacoes"/);
});
test("planned features are visibly disabled, not deceptive links", () => {
  assert.match(home, /planned\.map/);
  assert.match(home, /Em breve/);
  assert.doesNotMatch(home, /label:"Configurações",href:/);
  assert.match(home, /label:"Agentes de IA",href:"\/agentes"/);
  assert.match(home, /label:"Biblioteca",href:"\/biblioteca"/);
  assert.ok(existsSync(join(root, "src/app/agentes/page.tsx")));
  assert.ok(existsSync(join(root, "src/app/biblioteca/page.tsx")));
});
test("search entry opens a real searchable process catalog", () => {
  assert.match(home, /href="\/operacoes\/processos" className="evolve-toolbar-search"/);
  assert.ok(existsSync(join(root, "src/app/operacoes/processos/page.tsx")));
});
