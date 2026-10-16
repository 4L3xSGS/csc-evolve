import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const read=path=>readFileSync(path,"utf8");
test("operations and journey use same EVOLVE shell",()=>{
 assert.match(read("src/app/operacoes/layout.tsx"),/EvolveAppShell/);
 assert.match(read("src/app/jornada/layout.tsx"),/EvolveAppShell/);
});
test("shared shell includes all stages and operational routes",()=>{
 const shell=read("src/components/evolve-app-shell.tsx");
 for(const path of ["/jornada/assess","/jornada/execute","/jornada/monitor","/jornada/optimize","/operacoes/processos","/operacoes/iniciativas","/operacoes"])assert.ok(shell.includes(path),path);
 assert.match(shell,/usePathname/);
 assert.match(shell,/aria-current/);
});
test("legacy top bar removed from inner pages",()=>{
 assert.doesNotMatch(read("src/app/jornada/page.tsx"),/SiteHeader/);
 assert.doesNotMatch(read("src/app/jornada/[slug]/page.tsx"),/SiteHeader/);
 assert.doesNotMatch(read("src/app/operacoes/layout.tsx"),/OperationsShell/);
});
